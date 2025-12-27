package com.assetinventory.data.api

import android.util.Log
import com.assetinventory.BuildConfig
import com.assetinventory.utils.PreferencesHelper
import okhttp3.Interceptor
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.HttpException
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import java.io.IOException
import java.net.SocketTimeoutException
import java.net.UnknownHostException
import java.util.concurrent.TimeUnit

object RetrofitClient {
    // Sử dụng BuildConfig thay vì hardcode
    private val BASE_URL = BuildConfig.BASE_URL
    
    private val loggingInterceptor = HttpLoggingInterceptor().apply {
        // Chỉ log trong debug mode
        level = if (BuildConfig.ENABLE_LOGGING) {
            HttpLoggingInterceptor.Level.BODY
        } else {
            HttpLoggingInterceptor.Level.NONE
        }
    }
    
    private val authInterceptor = Interceptor { chain ->
        val original = chain.request()
        val token = PreferencesHelper.getToken()
        
        val requestBuilder = original.newBuilder()
            .header("Content-Type", "application/json")
        
        if (token != null) {
            requestBuilder.header("Authorization", "Bearer $token")
        }
        
        val request = requestBuilder.build()
        val response = chain.proceed(request)
        
        // Handle 401 Unauthorized
        if (response.code == 401) {
            PreferencesHelper.clearToken()
            PreferencesHelper.clearUser()
        }
        
        response
    }
    
    // Network error interceptor để xử lý lỗi mạng tốt hơn
    // Lưu ý: Không throw exception ở đây vì OkHttp sẽ tự xử lý
    // Chỉ log để debug, exception sẽ được handle ở Retrofit call
    private val networkErrorInterceptor = Interceptor { chain ->
        try {
            chain.proceed(chain.request())
        } catch (e: SocketTimeoutException) {
            Log.e("RetrofitClient", "Connection timeout", e)
            throw e // Re-throw để Retrofit xử lý
        } catch (e: UnknownHostException) {
            Log.e("RetrofitClient", "Unknown host", e)
            throw e // Re-throw để Retrofit xử lý
        } catch (e: IOException) {
            // Kiểm tra xem có phải là canceled không (không cần log)
            if (e.message?.contains("Canceled") == true) {
                throw e // Re-throw canceled exception
            }
            Log.e("RetrofitClient", "Network error", e)
            throw e // Re-throw để Retrofit xử lý
        }
    }
    
    private val okHttpClient = OkHttpClient.Builder()
        .addInterceptor(networkErrorInterceptor)
        .addInterceptor(authInterceptor)
        .addInterceptor(loggingInterceptor)
        .connectTimeout(30, TimeUnit.SECONDS)
        .readTimeout(30, TimeUnit.SECONDS)
        .writeTimeout(30, TimeUnit.SECONDS)
        .retryOnConnectionFailure(true) // Tự động retry khi mất kết nối
        .build()
    
    private val retrofit = Retrofit.Builder()
        .baseUrl(BASE_URL)
        .client(okHttpClient)
        .addConverterFactory(GsonConverterFactory.create())
        .build()
    
    val apiService: ApiService = retrofit.create(ApiService::class.java)
    
    /**
     * Custom exception để xử lý lỗi mạng với message thân thiện
     */
    class NetworkException(message: String, cause: Throwable) : Exception(message, cause)
    
    /**
     * Helper function để xử lý error và trả về message thân thiện
     */
    fun getErrorMessage(throwable: Throwable): String {
        return when (throwable) {
            is NetworkException -> throwable.message ?: "Lỗi kết nối mạng"
            is HttpException -> {
                when (throwable.code()) {
                    401 -> "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại"
                    403 -> "Bạn không có quyền thực hiện thao tác này"
                    404 -> "Không tìm thấy dữ liệu"
                    500, 502, 503 -> "Lỗi server. Vui lòng thử lại sau"
                    else -> "Lỗi: ${throwable.code()}"
                }
            }
            is SocketTimeoutException -> "Kết nối quá lâu. Vui lòng thử lại"
            is UnknownHostException -> "Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng"
            is IOException -> "Lỗi kết nối mạng. Vui lòng kiểm tra internet"
            else -> throwable.message ?: "Đã xảy ra lỗi không xác định"
        }
    }
}







































































