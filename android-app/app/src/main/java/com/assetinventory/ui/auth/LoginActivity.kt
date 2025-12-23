package com.assetinventory.ui.auth

import android.content.Intent
import android.os.Bundle
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import com.assetinventory.data.api.RetrofitClient
import com.assetinventory.databinding.ActivityLoginBinding
import com.assetinventory.ui.main.MainActivity
import com.assetinventory.utils.PreferencesHelper
import com.google.gson.Gson
import kotlinx.coroutines.launch

class LoginActivity : AppCompatActivity() {
    private lateinit var binding: ActivityLoginBinding
    
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityLoginBinding.inflate(layoutInflater)
        setContentView(binding.root)
        
        // Kiểm tra nếu đã đăng nhập
        if (PreferencesHelper.isAuthenticated()) {
            navigateToMain()
            return
        }
        
        setupListeners()
    }
    
    private fun setupListeners() {
        binding.btnLogin.setOnClickListener {
            val username = binding.etUsername.text.toString().trim()
            val password = binding.etPassword.text.toString().trim()
            
            if (username.isEmpty() || password.isEmpty()) {
                Toast.makeText(this, "Vui lòng nhập đầy đủ thông tin", Toast.LENGTH_SHORT).show()
                return@setOnClickListener
            }
            
            login(username, password)
        }
        
        binding.tvRegister.setOnClickListener {
            // Có thể mở RegisterActivity ở đây nếu cần
            Toast.makeText(this, "Tính năng đăng ký sẽ được thêm sau", Toast.LENGTH_SHORT).show()
        }
    }
    
    private fun login(username: String, password: String) {
        binding.btnLogin.isEnabled = false
        binding.progressBar.visibility = android.view.View.VISIBLE
        
        lifecycleScope.launch {
            try {
                val response = RetrofitClient.apiService.login(
                    com.assetinventory.data.api.LoginRequest(username, password)
                )
                
                if (response.isSuccessful && response.body() != null) {
                    val authResponse = response.body()!!
                    PreferencesHelper.saveToken(authResponse.token)
                    PreferencesHelper.saveUser(authResponse.user)
                    
                    val message = authResponse.message ?: "Đăng nhập thành công!"
                    Toast.makeText(this@LoginActivity, message, Toast.LENGTH_SHORT).show()
                    navigateToMain()
                } else {
                    val errorBody = response.errorBody()?.string()
                    val errorMessage = try {
                        val errorJson = Gson().fromJson(errorBody, Map::class.java)
                        errorJson["message"]?.toString() ?: "Đăng nhập thất bại"
                    } catch (e: Exception) {
                        errorBody ?: "Đăng nhập thất bại"
                    }
                    Toast.makeText(this@LoginActivity, errorMessage, Toast.LENGTH_SHORT).show()
                }
            } catch (e: Exception) {
                Toast.makeText(this@LoginActivity, "Lỗi kết nối: ${e.message}", Toast.LENGTH_SHORT).show()
            } finally {
                binding.btnLogin.isEnabled = true
                binding.progressBar.visibility = android.view.View.GONE
            }
        }
    }
    
    private fun navigateToMain() {
        val intent = Intent(this, MainActivity::class.java)
        intent.flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK
        startActivity(intent)
        finish()
    }
}

