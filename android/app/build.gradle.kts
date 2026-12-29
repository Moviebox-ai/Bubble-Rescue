plugins {
    id("com.android.application")
}

val appIdProp = (findProperty("APPLICATION_ID") as String?) ?: "com.movieboxai.gubloobubblerescue"
val versionCodeProp = ((findProperty("VERSION_CODE") as String?) ?: "1").toInt()
val versionNameProp = (findProperty("VERSION_NAME") as String?) ?: "1.0.0"

android {
    namespace = "com.movieboxai.gubloobubblerescue"
    compileSdk = 35

    defaultConfig {
        applicationId = appIdProp
        minSdk = 24
        targetSdk = 35
        versionCode = versionCodeProp
        versionName = versionNameProp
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
    implementation(platform("org.jetbrains.kotlin:kotlin-bom:1.8.22"))
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.webkit:webkit:1.12.1")
}
