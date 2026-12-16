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

    signingConfigs {
        getByName("debug") {
            // En GitHub, la Action pasa la llave de la PC de Jairo con -PllaveFirma=...
            val llave = providers.gradleProperty("llaveFirma").orNull
            if (llave != null) {
                storeFile = file(llave)
                storePassword = "android"
                keyAlias = "androiddebugkey"
                keyPassword = "android"
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            // Firmado con la llave de depuración (en GitHub, la de tu PC), para poder instalarlo directo.
            signingConfig = signingConfigs.getByName("debug")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    lint {
        checkReleaseBuilds = false
        abortOnError = false
    }
}

dependencies {
    // Evita el error «Duplicate class kotlin…» (mismo arreglo que MichiBook)
    implementation(platform("org.jetbrains.kotlin:kotlin-bom:1.8.22"))
}
