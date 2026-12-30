plugins {
    id("com.android.application")
}

val appIdProp = (findProperty("APPLICATION_ID") as String?) ?: "com.movieboxai.gubloobubblerescue"
val versionCodeProp = ((findProperty("VERSION_CODE") as String?) ?: "1").toInt()
val versionNameProp = (findProperty("VERSION_NAME") as String?) ?: "1.0.0"
val admobAppIdProp = (findProperty("ADMOB_APP_ID") as String?) ?: "ca-app-pub-5703232582358249~8838465731"
val admobInterstitialIdProp = (findProperty("ADMOB_INTERSTITIAL_UNIT_ID") as String?) ?: "ca-app-pub-5703232582358249/6861314289"
val admobRewardedIdProp = (findProperty("ADMOB_REWARDED_UNIT_ID") as String?) ?: "ca-app-pub-5703232582358249/4864250061"
val admobBannerIdProp = (findProperty("ADMOB_BANNER_UNIT_ID") as String?) ?: ""

android {
    namespace = "com.movieboxai.gubloobubblerescue"
    compileSdk = 35

    defaultConfig {
        applicationId = appIdProp
        minSdk = 24
        targetSdk = 35
        versionCode = versionCodeProp
        versionName = versionNameProp
        manifestPlaceholders["admobAppId"] = admobAppIdProp
        buildConfigField("String", "ADMOB_INTERSTITIAL_UNIT_ID", "\"$admobInterstitialIdProp\"")
        buildConfigField("String", "ADMOB_REWARDED_UNIT_ID", "\"$admobRewardedIdProp\"")
        buildConfigField("String", "ADMOB_BANNER_UNIT_ID", "\"$admobBannerIdProp\"")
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
            // Always use Google's official test ad unit IDs during debug builds to prevent invalid traffic.
            buildConfigField("String", "ADMOB_INTERSTITIAL_UNIT_ID", "\"ca-app-pub-3940256099942544/1033173712\"")
            buildConfigField("String", "ADMOB_REWARDED_UNIT_ID", "\"ca-app-pub-3940256099942544/5224354917\"")
            buildConfigField("String", "ADMOB_BANNER_UNIT_ID", "\"ca-app-pub-3940256099942544/6300978111\"")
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
    implementation(platform("org.jetbrains.kotlin:kotlin-bom:1.8.22"))
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.webkit:webkit:1.12.1")
    implementation("com.google.android.gms:play-services-ads:23.6.0")
}
