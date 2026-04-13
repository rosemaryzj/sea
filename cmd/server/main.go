package main

import (
	"context"
	"database/sql"
	"fmt"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"seedance/internal/auth"
	"seedance/internal/config"
	"seedance/internal/http/handler"
	volcprovider "seedance/internal/provider/volc"
	"seedance/internal/router"
	"seedance/internal/service"
	mysqlstore "seedance/internal/storage/mysql"
	tosstore "seedance/internal/storage/tos"

	"github.com/gin-gonic/gin"
	"github.com/redis/go-redis/v9"
	billingsdk "github.com/volcengine/volcengine-go-sdk/service/billing"
	"github.com/volcengine/volcengine-go-sdk/volcengine"
	"github.com/volcengine/volcengine-go-sdk/volcengine/credentials"
	"github.com/volcengine/volcengine-go-sdk/volcengine/session"
	gormmysql "gorm.io/driver/mysql"
	"gorm.io/gorm"

	_ "github.com/go-sql-driver/mysql"
)

func main() {
	cfg, err := config.Load("config.yaml")
	if err != nil {
		log.Fatal(err)
	}

	gormDB, db, err := openGormDB(
		gormmysql.Open(cfg.MySQL.DSN()),
		&gorm.Config{},
		cfg.MySQL,
	)
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()

	if err := gormDB.AutoMigrate(&mysqlstore.VideoTaskRecord{}, &mysqlstore.AssetRecord{}, &mysqlstore.APIKeyWhitelistRecord{}); err != nil {
		log.Fatal(err)
	}

	tosClient, err := tosstore.New(cfg.TOS)
	if err != nil {
		log.Fatal(err)
	}

	billingClient, err := newBillingClient(cfg.TOS)
	if err != nil {
		log.Fatal(err)
	}

	sessionStore, err := newRedisSessionStore(cfg.Redis)
	if err != nil {
		log.Fatal(err)
	}
	taskRepo := mysqlstore.NewVideoTaskRepo(gormDB)
	assetRepo := mysqlstore.NewAssetRepo(gormDB)
	apiKeyWhitelistRepo := mysqlstore.NewAPIKeyWhitelistRepo(gormDB)
	provider := volcprovider.NewClient(cfg.Volc.BaseURL, cfg.Volc.ModelIDs, cfg.Volc.EndpointIDs)
	assetService := service.NewAssetService(tosClient, assetRepo, nil)
	billingService := service.NewBillingService(billingClient, nil)
	taskService := service.NewVideoTaskService(taskRepo, provider, nil)
	taskService.SetPersistence(tosClient, nil)
	authHandler := handler.NewAuthHandler(sessionStore, provider)
	authHandler.SetAPIKeyWhitelist(cfg.Auth.EnableAPIKeyWhitelist, apiKeyWhitelistRepo)
	modelCapabilityHandler := handler.NewModelCapabilityHandler(service.NewModelCapabilityService())

	engine := router.New(router.Dependencies{
		AuthHandler:            authHandler,
		AssetHandler:           handler.NewAssetHandler(assetService),
		VideoTaskHandler:       handler.NewVideoTaskHandler(taskService),
		ModelCapabilityHandler: modelCapabilityHandler,
		BillingHandler:         handler.NewBillingHandler(billingService),
		SessionStore:           sessionStore,
	})
	wireFrontend(engine, "web/dist")

	log.Printf("seedance server listening on %s", cfg.Server.Address)
	log.Fatal(engine.Run(cfg.Server.Address))
}

func openGormDB(dialector gorm.Dialector, cfg *gorm.Config, mysqlCfg config.MySQLConfig) (*gorm.DB, *sql.DB, error) {
	if dialector == nil {
		return nil, nil, fmt.Errorf("gorm dialector is required")
	}
	if cfg == nil {
		cfg = &gorm.Config{}
	}

	gormDB, err := gorm.Open(dialector, cfg)
	if err != nil {
		return nil, nil, err
	}

	sqlDB, err := gormDB.DB()
	if err != nil {
		return nil, nil, err
	}

	sqlDB.SetMaxOpenConns(mysqlCfg.MaxOpenConns)
	sqlDB.SetMaxIdleConns(mysqlCfg.MaxIdleConns)
	sqlDB.SetConnMaxLifetime(time.Duration(mysqlCfg.ConnMaxLifetimeMinutes) * time.Minute)
	sqlDB.SetConnMaxIdleTime(time.Duration(mysqlCfg.ConnMaxIdleTimeMinutes) * time.Minute)

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	if err := sqlDB.PingContext(ctx); err != nil {
		return nil, nil, err
	}

	return gormDB, sqlDB, nil
}

func newRedisSessionStore(cfg config.RedisConfig) (auth.Store, error) {
	if err := cfg.Validate(); err != nil {
		return nil, err
	}

	client := redis.NewClient(&redis.Options{
		Addr:     cfg.Addr,
		Password: cfg.Password,
		DB:       cfg.DB,
	})

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	if err := client.Ping(ctx).Err(); err != nil {
		return nil, err
	}

	return auth.NewRedisSessionStore(client, cfg.KeyPrefix, time.Duration(cfg.SessionTTLHours)*time.Hour, nil), nil
}

func wireFrontend(engine *gin.Engine, distDir string) {
	indexFile := filepath.Join(distDir, "index.html")
	if _, err := os.Stat(indexFile); err != nil {
		return
	}

	assetsDir := filepath.Join(distDir, "assets")
	if _, err := os.Stat(assetsDir); err == nil {
		engine.Static("/assets", assetsDir)
	}

	engine.GET("/", func(c *gin.Context) {
		c.File(indexFile)
	})

	engine.NoRoute(func(c *gin.Context) {
		if strings.HasPrefix(c.Request.URL.Path, "/api/") {
			c.AbortWithStatus(http.StatusNotFound)
			return
		}

		c.File(indexFile)
	})
}

func newBillingClient(cfg config.TOSConfig) (*billingsdk.BILLING, error) {
	veCfg := volcengine.NewConfig().
		WithRegion("cn-beijing").
		WithEndpoint("billing.volcengineapi.com").
		WithCredentials(credentials.NewStaticCredentials(cfg.AccessKeyID, cfg.SecretAccessKey, ""))

	sess, err := session.NewSession(veCfg)
	if err != nil {
		return nil, err
	}
	return billingsdk.New(sess), nil
}
