package com.assetinventory

import android.app.Application
import com.assetinventory.utils.PreferencesHelper

class AssetInventoryApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        PreferencesHelper.init(this)
    }
}















































































