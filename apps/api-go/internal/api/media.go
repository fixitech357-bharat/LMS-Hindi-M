package api

import (
	"bytes"
	"crypto/sha1"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"mime/multipart"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"
)

var allowedUploadTypes = map[string]string{
	"image/jpeg":      ".jpg",
	"image/png":       ".png",
	"image/webp":      ".webp",
	"application/pdf": ".pdf",
	"video/mp4":       ".mp4",
}

func cloudinarySignature(params, secret string) string {
	h := sha1.Sum([]byte(params + secret))
	return hex.EncodeToString(h[:])
}

func (s *Server) cloudinaryUpload(data []byte, filename, mime string) (string, string, error) {
	timestamp := strconv.FormatInt(time.Now().Unix(), 10)
	folder := "quick-hindi-lms"
	signature := cloudinarySignature("folder="+folder+"&timestamp="+timestamp, s.Cfg.CloudinarySecret)

	var buf bytes.Buffer
	mw := multipart.NewWriter(&buf)
	if err := mw.WriteField("api_key", s.Cfg.CloudinaryKey); err != nil {
		return "", "", err
	}
	if err := mw.WriteField("timestamp", timestamp); err != nil {
		return "", "", err
	}
	if err := mw.WriteField("folder", folder); err != nil {
		return "", "", err
	}
	if err := mw.WriteField("signature", signature); err != nil {
		return "", "", err
	}
	part, err := mw.CreateFormFile("file", filename)
	if err != nil {
		return "", "", err
	}
	if _, err := part.Write(data); err != nil {
		return "", "", err
	}
	if err := mw.Close(); err != nil {
		return "", "", err
	}
	url := fmt.Sprintf("https://api.cloudinary.com/v1_1/%s/auto/upload", s.Cfg.CloudinaryCloud)
	req, err := http.NewRequest(http.MethodPost, url, &buf)
	if err != nil {
		return "", "", err
	}
	req.Header.Set("Content-Type", mw.FormDataContentType())
	client := &http.Client{Timeout: 60 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return "", "", err
	}
	defer resp.Body.Close()
	var out struct {
		SecureURL string `json:"secure_url"`
		PublicID  string `json:"public_id"`
		Error     struct {
			Message string `json:"message"`
		} `json:"error"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&out); err != nil {
		return "", "", err
	}
	if resp.StatusCode >= 400 || out.SecureURL == "" {
		msg := out.Error.Message
		if msg == "" {
			msg = fmt.Sprintf("cloudinary returned status %d", resp.StatusCode)
		}
		return "", "", errors.New(msg)
	}
	return out.SecureURL, out.PublicID, nil
}

func (s *Server) cloudinaryDestroy(publicID string) error {
	timestamp := strconv.FormatInt(time.Now().Unix(), 10)
	signature := cloudinarySignature("public_id="+publicID+"&timestamp="+timestamp, s.Cfg.CloudinarySecret)
	var lastErr error
	for _, resourceType := range []string{"image", "video", "raw"} {
		form := make(map[string]string)
		form["public_id"] = publicID
		form["timestamp"] = timestamp
		form["api_key"] = s.Cfg.CloudinaryKey
		form["signature"] = signature
		var buf bytes.Buffer
		mw := multipart.NewWriter(&buf)
		for k, v := range form {
			_ = mw.WriteField(k, v)
		}
		_ = mw.Close()
		url := fmt.Sprintf("https://api.cloudinary.com/v1_1/%s/%s/destroy", s.Cfg.CloudinaryCloud, resourceType)
		req, err := http.NewRequest(http.MethodPost, url, &buf)
		if err != nil {
			lastErr = err
			continue
		}
		req.Header.Set("Content-Type", mw.FormDataContentType())
		resp, err := (&http.Client{Timeout: 30 * time.Second}).Do(req)
		if err != nil {
			lastErr = err
			continue
		}
		var out struct {
			Result string `json:"result"`
		}
		_ = json.NewDecoder(resp.Body).Decode(&out)
		resp.Body.Close()
		if out.Result == "ok" || out.Result == "not found" {
			return nil
		}
		lastErr = fmt.Errorf("cloudinary destroy result: %s", out.Result)
	}
	return lastErr
}

func (s *Server) handleMediaUpload(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	r.Body = http.MaxBytesReader(w, r.Body, 26<<20)
	if err := r.ParseMultipartForm(25 << 20); err != nil {
		writeMsg(w, http.StatusBadRequest, "No file uploaded or file is larger than 25MB")
		return
	}
	file, header, err := r.FormFile("file")
	if err != nil {
		writeMsg(w, http.StatusBadRequest, "No file uploaded")
		return
	}
	defer file.Close()
	data, err := io.ReadAll(file)
	if err != nil {
		writeMsg(w, http.StatusBadRequest, "Could not read file")
		return
	}
	mime := header.Header.Get("Content-Type")
	if _, ok := allowedUploadTypes[mime]; !ok {
		mime = http.DetectContentType(data)
	}
	ext, ok := allowedUploadTypes[mime]
	if !ok {
		writeMsg(w, http.StatusBadRequest, "Invalid file type. Supported types: JPG, PNG, WEBP, PDF, MP4.")
		return
	}
	filename := filepath.Base(header.Filename)
	if filename == "" || filename == "." {
		filename = "upload" + ext
	}

	if s.Cfg.CloudinaryEnabled() {
		url, publicID, err := s.cloudinaryUpload(data, filename, mime)
		if err != nil {
			writeMsg(w, http.StatusInternalServerError, "Cloudinary upload failed: "+err.Error())
			return
		}
		writeJSON(w, http.StatusOK, map[string]string{"url": url, "publicId": publicID})
		return
	}

	// Local disk fallback when Cloudinary keys are not configured.
	if err := os.MkdirAll(s.Cfg.UploadDir, 0o755); err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not prepare upload folder")
		return
	}
	storedName := fmt.Sprintf("%d_%s%s", time.Now().UnixNano(), randHex(4), ext)
	storedPath := filepath.Join(s.Cfg.UploadDir, storedName)
	if err := os.WriteFile(storedPath, data, 0o644); err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not save upload")
		return
	}
	base := strings.TrimRight(s.Cfg.PublicBaseURL, "/")
	if base == "" {
		scheme := "http"
		if r.Header.Get("X-Forwarded-Proto") != "" {
			scheme = r.Header.Get("X-Forwarded-Proto")
		} else if r.TLS != nil {
			scheme = "https"
		}
		base = scheme + "://" + r.Host
	}
	writeJSON(w, http.StatusOK, map[string]string{
		"url":      base + "/uploads/" + storedName,
		"publicId": "local_" + storedName,
	})
}

func (s *Server) handleMediaDelete(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	publicID := strings.TrimSpace(r.PathValue("publicId"))
	if publicID == "" {
		writeMsg(w, http.StatusBadRequest, "publicId is required")
		return
	}
	if strings.HasPrefix(publicID, "local_") {
		name := filepath.Base(strings.TrimPrefix(publicID, "local_"))
		if name != "" && name != "." {
			_ = os.Remove(filepath.Join(s.Cfg.UploadDir, name))
		}
		writeMsg(w, http.StatusOK, "Media resource successfully deleted")
		return
	}
	if s.Cfg.CloudinaryEnabled() {
		if err := s.cloudinaryDestroy(publicID); err != nil {
			writeMsg(w, http.StatusInternalServerError, "Cloudinary delete failed: "+err.Error())
			return
		}
	}
	writeMsg(w, http.StatusOK, "Media resource successfully deleted")
}
