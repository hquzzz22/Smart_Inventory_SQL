# Keep SDK classes
-keep class com.seuic.uhf.** { *; }
# Add project specific ProGuard rules here.
-keep class com.assetinventory.** { *; }
-keepclassmembers class * {
    @com.google.gson.annotations.SerializedName <fields>;
}

# Keep UHF SDK
-keep class com.seuic.uhf.** { *; }





