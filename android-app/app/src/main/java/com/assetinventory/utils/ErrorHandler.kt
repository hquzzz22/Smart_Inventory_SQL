package com.assetinventory.utils

import android.content.Context
import android.widget.Toast
import com.assetinventory.data.api.RetrofitClient
import retrofit2.HttpException
import java.net.SocketTimeoutException
import java.net.UnknownHostException
import java.io.IOException

/**
 * Utility class để xử lý errors một cách nhất quán trong toàn bộ app
 */
object ErrorHandler {
    
    /**
     * Hiển thị error message thân thiện cho user
     */
    fun showError(context: Context?, throwable: Throwable, duration: Int = Toast.LENGTH_SHORT) {
        if (context == null) return
        
        val message = RetrofitClient.getErrorMessage(throwable)
        Toast.makeText(context, message, duration).show()
    }
    
    /**
     * Log error và trả về message thân thiện
     */
    fun getErrorMessage(throwable: Throwable): String {
        return RetrofitClient.getErrorMessage(throwable)
    }
    
    /**
     * Kiểm tra xem error có phải là network error không
     */
    fun isNetworkError(throwable: Throwable): Boolean {
        return throwable is RetrofitClient.NetworkException ||
                throwable is UnknownHostException ||
                throwable is SocketTimeoutException ||
                throwable is IOException
    }
    
    /**
     * Kiểm tra xem error có phải là authentication error không
     */
    fun isAuthError(throwable: Throwable): Boolean {
        return throwable is HttpException && throwable.code() == 401
    }
}

































