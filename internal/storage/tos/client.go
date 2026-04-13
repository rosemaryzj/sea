package tos

import (
	"context"
	"fmt"
	"io"
	"strings"
	"time"

	"seedance/internal/config"

	tosdk "github.com/volcengine/ve-tos-golang-sdk/v2/tos"
)

type Client struct {
	bucket         string
	endpoint       string
	publicEndpoint string
	inner          *tosdk.ClientV2
}

func New(cfg config.TOSConfig) (*Client, error) {
	client, err := tosdk.NewClientV2(
		cfg.Endpoint,
		tosdk.WithRegion(cfg.Region),
		tosdk.WithCredentials(tosdk.NewStaticCredentials(cfg.AccessKeyID, cfg.SecretAccessKey)),
	)
	if err != nil {
		return nil, err
	}

	return &Client{
		bucket:         cfg.Bucket,
		endpoint:       cfg.Endpoint,
		publicEndpoint: resolvePublicEndpoint(cfg),
		inner:          client,
	}, nil
}

func BuildObjectKey(usage string, now time.Time, ext string) string {
	return fmt.Sprintf(
		"seedance/assets/%s/%04d/%02d/%02d/%d.%s",
		usage,
		now.Year(),
		now.Month(),
		now.Day(),
		now.UnixNano(),
		strings.TrimPrefix(ext, "."),
	)
}

func BuildVideoObjectKey(now time.Time, ext string) string {
	return fmt.Sprintf(
		"seedance/videos/%04d/%02d/%02d/%d.%s",
		now.Year(),
		now.Month(),
		now.Day(),
		now.UnixNano(),
		strings.TrimPrefix(ext, "."),
	)
}

func (c *Client) Upload(ctx context.Context, key string, body io.Reader, size int64, contentType string) (string, error) {
	_, err := c.inner.PutObjectV2(ctx, &tosdk.PutObjectV2Input{
		PutObjectBasicInput: tosdk.PutObjectBasicInput{
			Bucket:        c.bucket,
			Key:           key,
			ContentLength: size,
			ContentType:   contentType,
			ContentDisposition: defaultPreviewDisposition(),
		},
		Content: body,
	})
	if err != nil {
		return "", err
	}

	return c.objectURL(key), nil
}

func defaultPreviewDisposition() string {
	return "inline"
}

func resolvePublicEndpoint(cfg config.TOSConfig) string {
	if strings.TrimSpace(cfg.PublicEndpoint) != "" {
		return cfg.PublicEndpoint
	}
	return cfg.Endpoint
}

func (c *Client) objectURL(key string) string {
	return fmt.Sprintf("https://%s.%s/%s", c.bucket, c.publicEndpoint, key)
}

func (c *Client) Delete(ctx context.Context, key string) error {
	_, err := c.inner.DeleteObjectV2(ctx, &tosdk.DeleteObjectV2Input{
		Bucket: c.bucket,
		Key:    key,
	})
	return err
}
