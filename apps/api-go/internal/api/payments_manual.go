package api

import (
	"errors"
	"net/http"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/quickhindi/api-go/internal/plans"
)

// handleManualPayment creates a UPI QR payment request with a payment screenshot.
// The plan is activated only after an admin or super admin approves the proof.
func (s *Server) handleManualPayment(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	var body struct {
		Plan      string `json:"plan"`
		Method    string `json:"method"`
		Reference string `json:"reference"`
		ProofURL  string `json:"proofUrl"`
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
	proofURL := strings.TrimSpace(body.ProofURL)
	if proofURL == "" {
		writeMsg(w, http.StatusBadRequest, "Payment screenshot is required")
		return
	}
	method := strings.TrimSpace(body.Method)
	if method == "" {
		method = "upi_qr"
	}
	orderID := "manual_" + randHex(8)
	p, err := scanPayment(s.DB.QueryRow(r.Context(),
		`INSERT INTO payments (user_id, plan_id, plan_name, amount, currency, razorpay_order_id, status,
		 payment_method, proof_url, proof_status, payment_reference, review_note)
		 VALUES ($1, $2, $3, $4, 'INR', $5, 'pending', $6, $7, 'pending', $8, '')
		 RETURNING `+paymentCols,
		au.ID, planDef.ID, planDef.Name, planDef.Price, orderID, method, proofURL, strings.TrimSpace(body.Reference)))
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not save payment request")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"message": "Payment details sent for verification. Your plan will activate after approval.",
		"payment": p,
	})
}

// handleListAllPayments returns all payments with user details for admin review.
func (s *Server) handleListAllPayments(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	status := strings.TrimSpace(r.URL.Query().Get("status"))
	query := `SELECT ` + paymentCols + ` FROM payments`
	args := []any{}
	if status != "" {
		query += ` WHERE status = $1`
		args = append(args, status)
	}
	query += ` ORDER BY created_at DESC LIMIT 200`
	rows, err := s.DB.Query(r.Context(), query, args...)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not load payments")
		return
	}
	defer rows.Close()
	list := make([]map[string]any, 0)
	for rows.Next() {
		p, err := scanPayment(rows)
		if err != nil {
			writeMsg(w, http.StatusInternalServerError, "Could not load payments")
			return
		}
		var name, email, memberID string
		_ = s.DB.QueryRow(r.Context(),
			`SELECT name, email, COALESCE(member_id, '') FROM users WHERE id = $1`, p.UserID).Scan(&name, &email, &memberID)
		list = append(list, map[string]any{
			"payment": p,
			"user": map[string]string{
				"id": p.UserID, "name": name, "email": email, "memberId": memberID,
			},
		})
	}
	writeJSON(w, http.StatusOK, list)
}

// handleReviewPayment lets an admin approve or reject a manual payment proof.
func (s *Server) handleReviewPayment(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	id := r.PathValue("id")
	if !isUUID(id) {
		writeMsg(w, http.StatusNotFound, "Payment not found")
		return
	}
	var body struct {
		Action string `json:"action"`
		Note   string `json:"note"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	action := strings.ToLower(strings.TrimSpace(body.Action))
	if action != "approve" && action != "reject" {
		writeMsg(w, http.StatusBadRequest, "Action must be approve or reject")
		return
	}
	ctx := r.Context()
	p, err := scanPayment(s.DB.QueryRow(ctx, `SELECT `+paymentCols+` FROM payments WHERE id = $1`, id))
	if errors.Is(err, pgx.ErrNoRows) {
		writeMsg(w, http.StatusNotFound, "Payment not found")
		return
	}
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not load payment")
		return
	}
	if p.Status == "paid" {
		writeMsg(w, http.StatusBadRequest, "This payment is already approved")
		return
	}
	note := strings.TrimSpace(body.Note)
	if action == "reject" {
		_, err = s.DB.Exec(ctx,
			`UPDATE payments SET status = 'failed', proof_status = 'rejected', review_note = $1,
			 reviewed_by = $2, reviewed_at = now(), updated_at = now() WHERE id = $3`,
			note, au.ID, p.ID)
		if err != nil {
			writeMsg(w, http.StatusInternalServerError, "Could not update payment")
			return
		}
		writeJSON(w, http.StatusOK, map[string]string{"message": "Payment proof rejected", "status": "rejected"})
		return
	}
	paymentID := p.PaymentReference
	if paymentID == "" {
		paymentID = "manual_" + p.ID[:8]
	}
	_, err = s.DB.Exec(ctx,
		`UPDATE payments SET status = 'paid', proof_status = 'approved', razorpay_payment_id = $1,
		 payment_method = COALESCE(NULLIF(payment_method, ''), 'upi_qr'), paid_at = now(),
		 review_note = $2, reviewed_by = $3, reviewed_at = now(), updated_at = now() WHERE id = $4`,
		paymentID, note, au.ID, p.ID)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not update payment")
		return
	}
	if _, err := s.activatePaidPlan(ctx, p.UserID, p.PlanName, p.ID); err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not activate subscription")
		return
	}
	// Notify the student that their plan is active.
	_, _ = s.DB.Exec(ctx,
		`INSERT INTO notifications (title, message, read, user_id, created_at, updated_at)
		 VALUES ('Payment approved', $1, FALSE, $2, now(), now())`,
		"Your payment for the "+p.PlanName+" plan is approved. The plan is active now.", p.UserID)
	writeJSON(w, http.StatusOK, map[string]string{"message": "Payment approved and plan activated", "status": "approved"})
}
