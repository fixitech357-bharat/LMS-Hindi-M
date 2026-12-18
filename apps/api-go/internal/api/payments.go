package api

import (
	"context"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/quickhindi/api-go/internal/plans"
)

func randHex(n int) string {
	b := make([]byte, n)
	if _, err := rand.Read(b); err != nil {
		return fmt.Sprintf("%x", time.Now().UnixNano())
	}
	return hex.EncodeToString(b)
}

func scanPayment(sc scanner) (PaymentJSON, error) {
	var p PaymentJSON
	err := sc.Scan(paymentDest(&p)...)
	return p, err
}

func (s *Server) upsertSubscription(ctx context.Context, userID, planName, paymentID string) (SubscriptionJSON, error) {
	var sub SubscriptionJSON
	err := s.DB.QueryRow(ctx,
		`INSERT INTO subscriptions (user_id, plan_name, status, start_date, end_date, payment_id, features, created_at, updated_at)
		 VALUES ($1, $2, 'active', now(), now() + interval '30 days', $3, $4, now(), now())
		 ON CONFLICT (user_id) DO UPDATE SET
		   plan_name = EXCLUDED.plan_name, status = 'active', start_date = EXCLUDED.start_date,
		   end_date = EXCLUDED.end_date, payment_id = EXCLUDED.payment_id,
		   features = EXCLUDED.features, updated_at = now()
		 RETURNING `+subscriptionCols,
		userID, planName, paymentID, plans.Features(planName)).Scan(subscriptionDest(&sub)...)
	if sub.Features == nil {
		sub.Features = []string{}
	}
	return sub, err
}

func (s *Server) activatePaidPlan(ctx context.Context, userID, planName, paymentID string) (SubscriptionJSON, error) {
	if _, err := s.DB.Exec(ctx, `UPDATE users SET subscription = $1, updated_at = now() WHERE id = $2`, planName, userID); err != nil {
		return SubscriptionJSON{}, err
	}
	return s.upsertSubscription(ctx, userID, planName, paymentID)
}

func createRazorpayOrder(keyID, keySecret string, amountPaise int, receipt string) (string, error) {
	payload := fmt.Sprintf(`{"amount":%d,"currency":"INR","receipt":%q}`, amountPaise, receipt)
	req, err := http.NewRequest(http.MethodPost, "https://api.razorpay.com/v1/orders", strings.NewReader(payload))
	if err != nil {
		return "", err
	}
	req.SetBasicAuth(keyID, keySecret)
	req.Header.Set("Content-Type", "application/json")
	client := &http.Client{Timeout: 15 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()
	var out struct {
		ID    string `json:"id"`
		Error struct {
			Description string `json:"description"`
			Message     string `json:"message"`
		} `json:"error"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&out); err != nil {
		return "", err
	}
	if resp.StatusCode >= 400 || out.ID == "" {
		msg := out.Error.Description
		if msg == "" {
			msg = out.Error.Message
		}
		if msg == "" {
			msg = fmt.Sprintf("razorpay returned status %d", resp.StatusCode)
		}
		return "", errors.New(msg)
	}
	return out.ID, nil
}

func (s *Server) handleCreateOrder(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	var body struct {
		Plan string `json:"plan"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	planDef := plans.Find(strings.TrimSpace(body.Plan))
	if planDef == nil {
		writeMsg(w, http.StatusBadRequest, "A valid plan is required")
		return
	}
	// Always use the catalog price. Never trust an amount from the client.
	orderAmount := planDef.Price
	var orderID string
	if s.Cfg.RazorpayEnabled() {
		receipt := fmt.Sprintf("receipt_%d", time.Now().UnixMilli())
		id, err := createRazorpayOrder(s.Cfg.RazorpayKeyID, s.Cfg.RazorpayKeySecret, orderAmount*100, receipt)
		if err != nil {
			writeMsg(w, http.StatusInternalServerError, "Could not create Razorpay order: "+err.Error())
			return
		}
		orderID = id
	} else {
		orderID = fmt.Sprintf("order_mock_%d", time.Now().UnixMilli())
	}
	_, err := s.DB.Exec(r.Context(),
		`INSERT INTO payments (user_id, plan_id, plan_name, amount, currency, razorpay_order_id, status)
		 VALUES ($1, $2, $3, $4, 'INR', $5, 'created')`,
		au.ID, planDef.ID, planDef.Name, orderAmount, orderID)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not save order")
		return
	}
	key := "mock_key_id"
	if s.Cfg.RazorpayEnabled() {
		key = s.Cfg.RazorpayKeyID
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"orderId":  orderID,
		"amount":   orderAmount,
		"currency": "INR",
		"key":      key,
	})
}

func (s *Server) handleVerifyPayment(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	var body struct {
		OrderID   string `json:"orderId"`
		PaymentID string `json:"paymentId"`
		Signature string `json:"signature"`
		Failed    bool   `json:"failed"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	if strings.TrimSpace(body.OrderID) == "" {
		writeMsg(w, http.StatusBadRequest, "OrderId is required")
		return
	}
	ctx := r.Context()
	p, err := scanPayment(s.DB.QueryRow(ctx,
		`SELECT `+paymentCols+` FROM payments WHERE razorpay_order_id = $1 AND user_id = $2`, body.OrderID, au.ID))
	if errors.Is(err, pgx.ErrNoRows) {
		writeMsg(w, http.StatusNotFound, "Order record not found")
		return
	}
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not load order")
		return
	}
	if body.Failed {
		_, _ = s.DB.Exec(ctx, `UPDATE payments SET status = 'failed', updated_at = now() WHERE id = $1`, p.ID)
		writeJSON(w, http.StatusOK, map[string]string{"message": "Payment marked as failed", "status": "failed"})
		return
	}

	isVerified := false
	if s.Cfg.RazorpayEnabled() && body.Signature != "" && body.PaymentID != "" {
		mac := hmac.New(sha256.New, []byte(s.Cfg.RazorpayKeySecret))
		mac.Write([]byte(body.OrderID + "|" + body.PaymentID))
		expected := hex.EncodeToString(mac.Sum(nil))
		isVerified = hmac.Equal([]byte(expected), []byte(body.Signature))
	} else if !s.Cfg.RazorpayEnabled() {
		// Mock/test mode: accept the order without a gateway signature.
		isVerified = true
	}

	if !isVerified {
		_, _ = s.DB.Exec(ctx, `UPDATE payments SET status = 'failed', updated_at = now() WHERE id = $1`, p.ID)
		writeMsg(w, http.StatusBadRequest, "Invalid payment signature validation")
		return
	}

	paymentID := strings.TrimSpace(body.PaymentID)
	if paymentID == "" {
		paymentID = "pay_mock_" + randHex(4)
	}
	_, err = s.DB.Exec(ctx,
		`UPDATE payments SET status = 'paid', razorpay_payment_id = $1, razorpay_signature = NULLIF($2, ''),
		 paid_at = now(), updated_at = now() WHERE id = $3`,
		paymentID, body.Signature, p.ID)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not update payment")
		return
	}
	sub, err := s.activatePaidPlan(ctx, au.ID, p.PlanName, p.ID)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not activate subscription")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"message":      "Payment successfully completed and verified!",
		"planName":     p.PlanName,
		"subscription": sub,
	})
}

func (s *Server) handlePaymentHistory(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	rows, err := s.DB.Query(r.Context(),
		`SELECT `+paymentCols+` FROM payments WHERE user_id = $1 ORDER BY created_at DESC`, au.ID)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not load payment history")
		return
	}
	defer rows.Close()
	list := make([]PaymentJSON, 0)
	for rows.Next() {
		p, err := scanPayment(rows)
		if err != nil {
			writeMsg(w, http.StatusInternalServerError, "Could not load payment history")
			return
		}
		list = append(list, p)
	}
	writeJSON(w, http.StatusOK, list)
}

func (s *Server) handlePaymentWebhook(w http.ResponseWriter, r *http.Request) {
	raw, err := io.ReadAll(io.LimitReader(r.Body, 1<<20))
	if err != nil {
		writeMsg(w, http.StatusBadRequest, "Could not read webhook body")
		return
	}
	mac := hmac.New(sha256.New, []byte(s.Cfg.RazorpayWebhookSecret))
	mac.Write(raw)
	digest := hex.EncodeToString(mac.Sum(nil))
	signature := r.Header.Get("X-Razorpay-Signature")
	if !hmac.Equal([]byte(digest), []byte(strings.TrimSpace(signature))) {
		w.Header().Set("Content-Type", "text/plain; charset=utf-8")
		w.WriteHeader(http.StatusBadRequest)
		_, _ = w.Write([]byte("Invalid webhook signature"))
		return
	}
	var payload struct {
		Event   string `json:"event"`
		Payload struct {
			Payment struct {
				Entity struct {
					OrderID string `json:"order_id"`
					ID      string `json:"id"`
					Method  string `json:"method"`
				} `json:"entity"`
			} `json:"payment"`
		} `json:"payload"`
	}
	if err := json.Unmarshal(raw, &payload); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid webhook payload")
		return
	}
	ctx := r.Context()
	if payload.Event == "payment.captured" {
		entity := payload.Payload.Payment.Entity
		p, err := scanPayment(s.DB.QueryRow(ctx,
			`SELECT `+paymentCols+` FROM payments WHERE razorpay_order_id = $1`, entity.OrderID))
		if err == nil && p.Status != "paid" {
			_, err = s.DB.Exec(ctx,
				`UPDATE payments SET status = 'paid', razorpay_payment_id = $1, payment_method = $2,
				 paid_at = now(), updated_at = now() WHERE id = $3`,
				entity.ID, entity.Method, p.ID)
			if err == nil {
				_, _ = s.activatePaidPlan(ctx, p.UserID, p.PlanName, p.ID)
			}
		}
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}
