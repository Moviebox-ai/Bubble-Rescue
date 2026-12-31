plugins {
    id("com.android.application")
}

val appIdProp = (findProperty("APPLICATION_ID") as String?) ?: "com.movieboxai.gubloobubblerescue"
val versionCodeProp = ((findProperty("VERSION_CODE") as String?) ?: "1").toInt()
val versionNameProp = (findProperty("VERSION_NAME") as String?) ?: "1.0.0"
val unityGameIdProp = (findProperty("UNITY_ADS_GAME_ID") as String?) ?: "800573544"
val unityBannerPlacementProp = (findProperty("UNITY_ADS_BANNER_PLACEMENT_ID") as String?) ?: "BP_Banner_Android"
val unityInterstitialPlacementProp = (findProperty("UNITY_ADS_INTERSTITIAL_PLACEMENT_ID") as String?) ?: "BP_Interstitial_Android"
val unityRewardedPlacementProp = (findProperty("UNITY_ADS_REWARDED_PLACEMENT_ID") as String?) ?: "BP_Rewarded_Android"

android {
    namespace = "com.movieboxai.gubloobubblerescue"
    compileSdk = 35

    defaultConfig {
        applicationId = appIdProp
        minSdk = 24
        targetSdk = 35
        versionCode = versionCodeProp
        versionName = versionNameProp
        buildConfigField("String", "UNITY_ADS_GAME_ID", "\"$unityGameIdProp\"")
        buildConfigField("String", "UNITY_ADS_BANNER_PLACEMENT_ID", "\"$unityBannerPlacementProp\"")
        buildConfigField("String", "UNITY_ADS_INTERSTITIAL_PLACEMENT_ID", "\"$unityInterstitialPlacementProp\"")
        buildConfigField("String", "UNITY_ADS_REWARDED_PLACEMENT_ID", "\"$unityRewardedPlacementProp\"")
    }

    buildFeatures {
        buildConfig = true
    }

    signingConfigs {
        val ksPath = System.getenv("KEYSTORE_PATH")
        val ksPass = System.getenv("KEYSTORE_PASSWORD")
        val kAlias = System.getenv("KEY_ALIAS")
        val kPass = System.getenv("KEY_PASSWORD")
        if (!ksPath.isNullOrBlank() && !ksPass.isNullOrBlank() && !kAlias.isNullOrBlank() && !kPass.isNullOrBlank()) {
            create("release") {
                storeFile = file(ksPath)
                storePassword = ksPass
                keyAlias = kAlias
                keyPassword = kPass
            }
        }
    }

    buildTypes {
        getByName("debug") {
            isMinifyEnabled = false
        }
        getByName("release") {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            signingConfigs.findByName("release")?.let {
                signingConfig = it
            }
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    androidResources {
        // Keep JS/JSON/image assets untouched so WebViewAssetLoader serves exact MIME types fast
        noCompress += listOf("js", "mjs", "css", "json", "png", "jpg", "jpeg", "webp", "svg")
    }
}

dependencies {
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.webkit:webkit:1.12.1")
    implementation("com.unity3d.ads:unity-ads:4.22.0")
}
