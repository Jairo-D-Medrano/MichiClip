plugins {
    id("com.android.application")
}

android {
    namespace = "com.michiclip.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.michiclip.app"
        minSdk = 24
        targetSdk = 34
        versionCode = 11
        versionName = "1.9"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    // Evita el error «Duplicate class kotlin…» (mismo arreglo que MichiBook)
    implementation(platform("org.jetbrains.kotlin:kotlin-bom:1.8.22"))
}
