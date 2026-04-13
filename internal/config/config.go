package config

import (
	"fmt"
	"os"
	"strings"

	"gopkg.in/yaml.v3"
)

type Config struct {
	Server ServerConfig `yaml:"server"`
	MySQL  MySQLConfig  `yaml:"mysql"`
	Volc   VolcConfig   `yaml:"volc"`
	TOS    TOSConfig    `yaml:"tos"`
	Redis  RedisConfig  `yaml:"redis"`
	Auth   AuthConfig   `yaml:"auth"`
}

type ServerConfig struct {
	Address string `yaml:"address"`
}

type MySQLConfig struct {
	Host                   string `yaml:"host"`
	Port                   int    `yaml:"port"`
	Database               string `yaml:"database"`
	Username               string `yaml:"username"`
	Password               string `yaml:"password"`
	MaxOpenConns           int    `yaml:"max_open_conns"`
	MaxIdleConns           int    `yaml:"max_idle_conns"`
	ConnMaxLifetimeMinutes int    `yaml:"conn_max_lifetime_minutes"`
	ConnMaxIdleTimeMinutes int    `yaml:"conn_max_idle_time_minutes"`
}

func (c MySQLConfig) DSN() string {
	return fmt.Sprintf(
		"%s:%s@tcp(%s:%d)/%s?charset=utf8mb4&parseTime=True&loc=Local",
		c.Username,
		c.Password,
		c.Host,
		c.Port,
		c.Database,
	)
}

type VolcConfig struct {
	BaseURL     string            `yaml:"base_url"`
	ModelIDs    map[string]string `yaml:"model_ids"`
	EndpointIDs map[string]string `yaml:"endpoint_ids"`
}

type TOSConfig struct {
	Region          string `yaml:"region"`
	Bucket          string `yaml:"bucket"`
	Endpoint        string `yaml:"endpoint"`
	PublicEndpoint  string `yaml:"public_endpoint"`
	S3Endpoint      string `yaml:"s3_endpoint"`
	AccessKeyID     string `yaml:"access_key_id"`
	SecretAccessKey string `yaml:"secret_access_key"`
}

type RedisConfig struct {
	Addr            string `yaml:"addr"`
	Password        string `yaml:"password"`
	DB              int    `yaml:"db"`
	KeyPrefix       string `yaml:"key_prefix"`
	SessionTTLHours int    `yaml:"session_ttl_hours"`
}

type AuthConfig struct {
	EnableAPIKeyWhitelist bool `yaml:"enable_api_key_whitelist"`
}

func (c RedisConfig) Validate() error {
	if strings.TrimSpace(c.Addr) == "" {
		return fmt.Errorf("redis addr is required")
	}
	if strings.TrimSpace(c.Password) == "" {
		return fmt.Errorf("redis password is required")
	}
	if strings.TrimSpace(c.KeyPrefix) == "" {
		return fmt.Errorf("redis key_prefix is required")
	}
	if c.SessionTTLHours <= 0 {
		return fmt.Errorf("redis session_ttl_hours must be greater than 0")
	}
	if c.DB < 0 {
		return fmt.Errorf("redis db must be greater than or equal to 0")
	}
	return nil
}

func Load(path string) (*Config, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return nil, fmt.Errorf("read config %s: %w", path, err)
	}

	var cfg Config
	if err := yaml.Unmarshal(data, &cfg); err != nil {
		return nil, fmt.Errorf("unmarshal config %s: %w", path, err)
	}

	return &cfg, nil
}
