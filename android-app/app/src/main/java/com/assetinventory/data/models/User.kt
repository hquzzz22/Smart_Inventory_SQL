package com.assetinventory.data.models

import com.google.gson.annotations.SerializedName

data class User(
    @SerializedName("id") val id: String? = null,
    @SerializedName("_id") val mongoId: String? = null, // Hỗ trợ cả 2 format
    val username: String,
    val fullName: String,
    val role: String
)

