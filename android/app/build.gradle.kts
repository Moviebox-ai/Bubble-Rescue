plugins {
    id("com.android.application")
}

val appIdProp = (findProperty("APPLICATION_ID") as String?) ?: "com.movieboxai.gubloobubblerescue"
val versionCodeProp = ((findProperty("VERSION_CODE") as String?)?.trim()?.toIntOrNull()) ?: 1
val versionNameProp = (findProperty("VERSION_NAME") as String?) ?: "1.0.0"
val unityGameIdProp = (findProperty("UNITY_ADS_GAME_ID") as String?) ?: "800573544"
val unityBannerPlacementProp = (findProperty("UNITY_ADS_BANNER_PLACEMENT_ID") as String?) ?: "BP_Banner_Android"
val unityInterstitialPlacementProp = (findProperty("UNITY_ADS_INTERSTITIAL_PLACEMENT_ID") as String?) ?: "BP_Interstitial_Android"
val unityRewardedPlacementProp = (findProperty("UNITY_ADS_REWARDED_PLACEMENT_ID") as String?) ?: "BP_Rewarded_Android"

fun escapeJavaString(value: String): String =
    value.replace("\\", "\\\\").replace("\"", "\\\"")

android {
    namespace = "com.movieboxai.gubloobubblerescue"
    compileSdk = 36

    defaultConfig {
        applicationId = appIdProp
        minSdk = 24
        targetSdk = 36
        versionCode = versionCodeProp
        versionName = versionNameProp
        buildConfigField("String", "UNITY_ADS_GAME_ID", "\"${escapeJavaString(unityGameIdProp)}\"")
        buildConfigField("String", "UNITY_ADS_BANNER_PLACEMENT_ID", "\"${escapeJavaString(unityBannerPlacementProp)}\"")
        buildConfigField("String", "UNITY_ADS_INTERSTITIAL_PLACEMENT_ID", "\"${escapeJavaString(unityInterstitialPlacementProp)}\"")
        buildConfigField("String", "UNITY_ADS_REWARDED_PLACEMENT_ID", "\"${escapeJavaString(unityRewardedPlacementProp)}\"")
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
        // Keep JS/JSON/binary/font/image assets untouched so WebViewAssetLoader serves exact MIME types fast
        noCompress += listOf("js", "mjs", "css", "json", "png", "jpg", "jpeg", "webp", "svg", "bin", "woff2")
    }
}

dependencies {
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.webkit:webkit:1.12.1")
    implementation("com.unity3d.ads:unity-ads:4.22.0")
}
