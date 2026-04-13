package model

import "time"

type Asset struct {
	AssetID     string    `json:"asset_id"`
	APIKeyHash  string    `json:"-"`
	Kind        string    `json:"kind"`
	URL         string    `json:"url"`
	PreviewURL  string    `json:"preview_url"`
	ObjectKey   string    `json:"object_key"`
	Filename    string    `json:"filename"`
	ContentType string    `json:"content_type"`
	Size        int64     `json:"size"`
	Usage       string    `json:"usage"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}
