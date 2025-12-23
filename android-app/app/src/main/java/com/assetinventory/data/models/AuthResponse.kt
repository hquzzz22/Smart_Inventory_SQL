package com.assetinventory.data.models

data class AuthResponse(
    val message: String? = null,
    val token: String,
    val user: User
)

