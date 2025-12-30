package com.assetinventory.utils

import android.content.Context
import android.content.SharedPreferences
import com.assetinventory.data.models.User
import com.google.gson.Gson

object PreferencesHelper {
    private const val PREFS_NAME = "AssetInventoryPrefs"
    private const val KEY_TOKEN = "token"
    private const val KEY_USER = "user"
    
    private lateinit var prefs: SharedPreferences
    
    fun init(context: Context) {
        prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    }
    
    fun saveToken(token: String) {
        prefs.edit().putString(KEY_TOKEN, token).apply()
    }
    
    fun getToken(): String? {
        return prefs.getString(KEY_TOKEN, null)
    }
    
    fun saveUser(user: User) {
        val userJson = Gson().toJson(user)
        prefs.edit().putString(KEY_USER, userJson).apply()
    }
    
    fun getUser(): User? {
        val userJson = prefs.getString(KEY_USER, null)
        return if (userJson != null) {
            Gson().fromJson(userJson, User::class.java)
        } else {
            null
        }
    }
    
    fun clearToken() {
        prefs.edit().remove(KEY_TOKEN).apply()
    }
    
    fun clearUser() {
        prefs.edit().remove(KEY_USER).apply()
    }
    
    fun isAuthenticated(): Boolean {
        return getToken() != null
    }
    
    fun logout() {
        clearToken()
        clearUser()
    }
}







































































































