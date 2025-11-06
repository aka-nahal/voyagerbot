# Building APK for Android

## Prerequisites

1. **Android Studio** - Download and install from https://developer.android.com/studio
2. **JDK 17** - Required for Android development (usually bundled with Android Studio)
3. **Android SDK** - Installed via Android Studio

## Building the APK

### Option 1: Using Gradle (Command Line)

1. **Build Next.js app and sync with Capacitor:**
   ```bash
   cd frontend
   npm run build:android
   ```

2. **Build the APK using Gradle:**
   ```bash
   cd android
   ./gradlew assembleRelease
   ```

   The APK will be located at:
   `android/app/build/outputs/apk/release/app-release-unsigned.apk`

3. **To build a signed APK** (required for distribution):
   - Create a keystore first (one-time setup):
     ```bash
     keytool -genkey -v -keystore voyagerbot-release-key.jks -keyalg RSA -keysize 2048 -validity 10000 -alias voyagerbot
     ```
   - Configure signing in `android/app/build.gradle`:
     ```gradle
     android {
         signingConfigs {
             release {
                 storeFile file('../voyagerbot-release-key.jks')
                 storePassword 'your-keystore-password'
                 keyAlias 'voyagerbot'
                 keyPassword 'your-key-password'
             }
         }
         buildTypes {
             release {
                 signingConfig signingConfigs.release
                 minifyEnabled true
                 shrinkResources true
             }
         }
     }
     ```
   - Build signed APK:
     ```bash
     ./gradlew assembleRelease
     ```

### Option 2: Using Android Studio

1. **Build and sync:**
   ```bash
   cd frontend
   npm run build:android
   ```

2. **Open in Android Studio:**
   ```bash
   cd frontend
   npm run android:open
   ```

3. **In Android Studio:**
   - Go to `Build` → `Generate Signed Bundle / APK`
   - Select APK
   - Choose your keystore (or create one)
   - Select release build variant
   - Build the APK

## Installing the APK

### Debug APK (unsigned, for testing)
```bash
cd android
./gradlew assembleDebug
adb install app/build/outputs/apk/debug/app-debug.apk
```

### Release APK (unsigned)
```bash
cd android
./gradlew assembleRelease
adb install -r app/build/outputs/apk/release/app-release-unsigned.apk
```

## Notes

- The app connects to your robot backend via WebSocket. Make sure the backend IP is correctly configured in the app settings.
- First build may take several minutes as Gradle downloads dependencies.
- For Windows, use `gradlew.bat` instead of `./gradlew`.

## Troubleshooting

- **Build fails with "SDK not found"**: Open Android Studio and install Android SDK via SDK Manager
- **Java version error**: Ensure JDK 17 is installed and JAVA_HOME is set correctly
- **Permission errors**: Make sure AndroidManifest.xml has required permissions for network access

