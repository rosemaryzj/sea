package model

import "time"

type RefreshHint struct {
	Phase           string `json:"phase"`
	NextPollAfterMS int    `json:"next_poll_after_ms"`
}

type VideoTask struct {
	ID                        string       `json:"id"`
	APIKeyHash                string       `json:"-"`
	ProviderTaskID            string       `json:"provider_task_id"`
	Model                     string       `json:"model"`
	ExecutedModel             string       `json:"executed_model"`
	Mode                      string       `json:"mode"`
	Status                    string       `json:"status"`
	Prompt                    string       `json:"prompt"`
	ImageURLsJSON             string       `json:"image_urls_json"`
	VideoURLsJSON             string       `json:"video_urls_json"`
	AudioURLsJSON             string       `json:"audio_urls_json"`
	FirstFrameURL             string       `json:"first_frame_url"`
	LastFrameURL              string       `json:"last_frame_url"`
	ResultVideoURL            string       `json:"result_video_url"`
	CoverImageURL             string       `json:"cover_image_url"`
	ErrorCode                 string       `json:"error_code"`
	ErrorMessage              string       `json:"error_message"`
	RawProviderResponseJSON   string       `json:"-"`
	ReplayMetadataJSON        string       `json:"replay_metadata_json,omitempty"`
	FallbackUsed              bool         `json:"fallback_used"`
	FallbackReason            string       `json:"fallback_reason"`
	PersistentObjectKey       string       `json:"persistent_object_key"`
	PersistentStorageProvider string       `json:"persistent_storage_provider"`
	EstimatedTokens           int64        `json:"estimated_tokens"`
	ActualTokens              int64        `json:"actual_tokens"`
	DisplayTokens             int64        `json:"display_tokens"`
	PolledAt                  *time.Time   `json:"polled_at,omitempty"`
	RefreshHint               *RefreshHint `json:"refresh_hint,omitempty"`
	CreatedAt                 time.Time    `json:"created_at"`
	UpdatedAt                 time.Time    `json:"updated_at"`
}
