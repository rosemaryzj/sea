package service

import "context"

type ModelCapability struct {
	Value string                    `json:"value"`
	Label string                    `json:"label"`
	Badge string                    `json:"badge,omitempty"`
	Meta  string                    `json:"meta,omitempty"`
	Modes map[string]ModeCapability `json:"modes"`
}

type ModeCapability struct {
	DefaultResolution          string         `json:"default_resolution"`
	SupportedResolutions       []string       `json:"supported_resolutions"`
	DefaultRatio               string         `json:"default_ratio"`
	SupportedRatios            []string       `json:"supported_ratios"`
	DefaultDuration            int64          `json:"default_duration"`
	SupportedDurations         []int64        `json:"supported_durations"`
	DefaultExecutionTimeout    int64          `json:"default_execution_timeout"`
	SupportedExecutionTimeouts []int64        `json:"supported_execution_timeouts"`
	MaxCount                   int            `json:"max_count"`
	AssetLimits                map[string]int `json:"asset_limits"`
	SupportsGenerateAudio      bool           `json:"supports_generate_audio"`
	SupportsWatermark          bool           `json:"supports_watermark"`
	SupportsReturnLastFrame    bool           `json:"supports_return_last_frame"`
	SupportsCameraFixed        bool           `json:"supports_camera_fixed"`
	SupportsWebSearch          bool           `json:"supports_web_search"`
	SupportsExecutionTimeout   bool           `json:"supports_execution_timeout"`
}

type ModelCapabilityList struct {
	Models []ModelCapability `json:"models"`
}

type ModelCapabilityLister interface {
	List(ctx context.Context) ModelCapabilityList
}

type ModelCapabilityService struct{}

func NewModelCapabilityService() *ModelCapabilityService {
	return &ModelCapabilityService{}
}

func (s *ModelCapabilityService) List(_ context.Context) ModelCapabilityList {
	sharedRatios := []string{"adaptive", "16:9", "4:3", "1:1", "3:4", "9:16", "21:9"}
	seedance20Durations := []int64{4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15}
	supportedExecutionTimeouts := make([]int64, 72)
	for index := range supportedExecutionTimeouts {
		supportedExecutionTimeouts[index] = int64(index+1) * 3600
	}

	return ModelCapabilityList{
		Models: []ModelCapability{
			{
				Value: "Doubao-Seedance-2.0",
				Label: "Doubao-Seedance-2.0",
				Badge: "推荐",
				Meta:  "260128",
				Modes: map[string]ModeCapability{
					"reference": {
						DefaultResolution:          "720p",
						SupportedResolutions:       []string{"480p", "720p"},
						DefaultRatio:               "adaptive",
						SupportedRatios:            sharedRatios,
						DefaultDuration:            5,
						SupportedDurations:         seedance20Durations,
						DefaultExecutionTimeout:    172800,
						SupportedExecutionTimeouts: supportedExecutionTimeouts,
						MaxCount:                   8,
						AssetLimits:                map[string]int{"image": 9, "video": 3, "audio": 3},
						SupportsGenerateAudio:      true,
						SupportsWatermark:          true,
						SupportsReturnLastFrame:    true,
						SupportsCameraFixed:        false,
						SupportsWebSearch:          true,
						SupportsExecutionTimeout:   true,
					},
					"frame": {
						DefaultResolution:          "720p",
						SupportedResolutions:       []string{"480p", "720p"},
						DefaultRatio:               "adaptive",
						SupportedRatios:            sharedRatios,
						DefaultDuration:            5,
						SupportedDurations:         seedance20Durations,
						DefaultExecutionTimeout:    172800,
						SupportedExecutionTimeouts: supportedExecutionTimeouts,
						MaxCount:                   8,
						AssetLimits:                map[string]int{"first_frame": 1, "last_frame": 1},
						SupportsGenerateAudio:      true,
						SupportsWatermark:          true,
						SupportsReturnLastFrame:    true,
						SupportsCameraFixed:        false,
						SupportsWebSearch:          true,
						SupportsExecutionTimeout:   true,
					},
				},
			},
			{
				Value: "Doubao-Seedance-2.0-fast",
				Label: "Doubao-Seedance-2.0-fast",
				Badge: "快速",
				Meta:  "260128",
				Modes: map[string]ModeCapability{
					"reference": {
						DefaultResolution:          "720p",
						SupportedResolutions:       []string{"480p", "720p"},
						DefaultRatio:               "adaptive",
						SupportedRatios:            sharedRatios,
						DefaultDuration:            5,
						SupportedDurations:         seedance20Durations,
						DefaultExecutionTimeout:    172800,
						SupportedExecutionTimeouts: supportedExecutionTimeouts,
						MaxCount:                   8,
						AssetLimits:                map[string]int{"image": 9, "video": 3, "audio": 3},
						SupportsGenerateAudio:      true,
						SupportsWatermark:          true,
						SupportsReturnLastFrame:    true,
						SupportsCameraFixed:        false,
						SupportsWebSearch:          true,
						SupportsExecutionTimeout:   true,
					},
					"frame": {
						DefaultResolution:          "720p",
						SupportedResolutions:       []string{"480p", "720p"},
						DefaultRatio:               "adaptive",
						SupportedRatios:            sharedRatios,
						DefaultDuration:            5,
						SupportedDurations:         seedance20Durations,
						DefaultExecutionTimeout:    172800,
						SupportedExecutionTimeouts: supportedExecutionTimeouts,
						MaxCount:                   8,
						AssetLimits:                map[string]int{"first_frame": 1, "last_frame": 1},
						SupportsGenerateAudio:      true,
						SupportsWatermark:          true,
						SupportsReturnLastFrame:    true,
						SupportsCameraFixed:        false,
						SupportsWebSearch:          true,
						SupportsExecutionTimeout:   true,
					},
				},
			},
		},
	}
}
