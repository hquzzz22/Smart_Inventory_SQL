package com.assetinventory.ui.main

import android.content.Intent
import android.os.Bundle
import android.view.KeyEvent
import android.view.Menu
import android.view.MenuItem
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.fragment.app.Fragment
import com.assetinventory.R
import com.assetinventory.databinding.ActivityMainBinding
import com.assetinventory.ui.auth.LoginActivity
import com.assetinventory.ui.assets.AssetListFragment
import com.assetinventory.ui.sheets.ExtraScannedFragment
import com.assetinventory.ui.sheets.SheetDetailFragment
import com.assetinventory.ui.sheets.SheetListFragment
import com.assetinventory.utils.PreferencesHelper

class MainActivity : AppCompatActivity() {
    private lateinit var binding: ActivityMainBinding
    
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityMainBinding.inflate(layoutInflater)
        setContentView(binding.root)
        
        // Kiểm tra authentication
        if (!PreferencesHelper.isAuthenticated()) {
            navigateToLogin()
            return
        }
        
        setSupportActionBar(binding.toolbar)
        // Cố định title là SHINGTAK
        supportActionBar?.title = "SHINGTAK"
        
        // Setup bottom navigation
        binding.bottomNavigation.setOnItemSelectedListener { item ->
            when (item.itemId) {
                R.id.nav_assets -> {
                    replaceFragment(AssetListFragment())
                    true
                }
                R.id.nav_sheets -> {
                    replaceFragment(SheetListFragment())
                    true
                }
                else -> false
            }
        }
        
        // Load AssetListFragment mặc định
        if (savedInstanceState == null) {
            replaceFragment(AssetListFragment())
            binding.bottomNavigation.selectedItemId = R.id.nav_assets
        }
    }
    
    override fun onCreateOptionsMenu(menu: Menu): Boolean {
        menuInflater.inflate(R.menu.main_menu, menu)
        return true
    }
    
    override fun onOptionsItemSelected(item: MenuItem): Boolean {
        return when (item.itemId) {
            android.R.id.home -> {
                // Handle back button in toolbar
                if (supportFragmentManager.backStackEntryCount > 0) {
                    supportFragmentManager.popBackStack()
                } else {
                    onBackPressed()
                }
                true
            }
            R.id.menu_logout -> {
                logout()
                true
            }
            else -> super.onOptionsItemSelected(item)
        }
    }
    
    override fun onBackPressed() {
        val currentFragment = supportFragmentManager.findFragmentById(R.id.fragment_container)
        
        if (supportFragmentManager.backStackEntryCount > 0) {
            supportFragmentManager.popBackStack()
            // Giữ title cố định là SHINGTAK
            supportActionBar?.title = "SHINGTAK"
            // Update back button visibility after going back
            val currentFragment = supportFragmentManager.findFragmentById(R.id.fragment_container)
            when (currentFragment) {
                is SheetListFragment -> {
                    supportActionBar?.setDisplayHomeAsUpEnabled(false)
                }
                is AssetListFragment -> {
                    supportActionBar?.setDisplayHomeAsUpEnabled(false)
                }
                is com.assetinventory.ui.sheets.CreateSheetFragment -> {
                    supportActionBar?.setDisplayHomeAsUpEnabled(true)
                }
            }
        } else {
            super.onBackPressed()
        }
    }
    
    override fun onSupportNavigateUp(): Boolean {
        onBackPressed()
        return true
    }
    
    private fun logout() {
        PreferencesHelper.logout()
        Toast.makeText(this, "Đã đăng xuất", Toast.LENGTH_SHORT).show()
        navigateToLogin()
    }
    
    private fun navigateToLogin() {
        val intent = Intent(this, LoginActivity::class.java)
        intent.flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK
        startActivity(intent)
        finish()
    }
    
    fun replaceFragment(fragment: Fragment, addToBackStack: Boolean = false) {
        val transaction = supportFragmentManager.beginTransaction()
            .replace(R.id.fragment_container, fragment)
        
        if (addToBackStack) {
            transaction.addToBackStack(null)
        }
        
        transaction.commit()
        
        // Giữ title cố định là SHINGTAK
        supportActionBar?.title = "SHINGTAK"
        
        // Update back button visibility
        when (fragment) {
            is SheetListFragment, is AssetListFragment -> {
                supportActionBar?.setDisplayHomeAsUpEnabled(false)
            }
            is com.assetinventory.ui.sheets.CreateSheetFragment -> {
                supportActionBar?.setDisplayHomeAsUpEnabled(true)
            }
            else -> {
                supportActionBar?.setDisplayHomeAsUpEnabled(addToBackStack)
            }
        }
    }

    // Lắng nghe phím trigger của máy quét (hardware key)
    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        // Bỏ qua phím âm lượng để giữ chức năng tăng/giảm âm thanh bình thường
        if (event.keyCode == KeyEvent.KEYCODE_VOLUME_UP || event.keyCode == KeyEvent.KEYCODE_VOLUME_DOWN) {
            return super.dispatchKeyEvent(event)
        }

        // Bỏ qua các phím hệ thống quan trọng
        if (event.keyCode == KeyEvent.KEYCODE_BACK || 
            event.keyCode == KeyEvent.KEYCODE_HOME || 
            event.keyCode == KeyEvent.KEYCODE_MENU ||
            event.keyCode == KeyEvent.KEYCODE_POWER) {
            return super.dispatchKeyEvent(event)
        }

        // Kiểm tra xem có EditText nào đang focused không - nếu có thì không xử lý trigger
        val currentFocus = currentFocus
        if (currentFocus is android.widget.EditText || currentFocus is com.google.android.material.textfield.TextInputEditText) {
            // Cho phép keyboard input bình thường
            return super.dispatchKeyEvent(event)
        }

        // Tìm fragment hiện tại
        val currentFragment = supportFragmentManager.findFragmentById(R.id.fragment_container)
        val sheetDetailFragment = currentFragment as? SheetDetailFragment

        // Chỉ xử lý khi SheetDetailFragment đang sẵn sàng quét
        if (sheetDetailFragment != null && sheetDetailFragment.isReadyForScanning()) {
            when (event.action) {
                KeyEvent.ACTION_DOWN -> {
                    // Gọi triggerDown khi nhấn phím, chỉ xử lý nếu được chấp nhận
                    val handled = sheetDetailFragment.onTriggerDown(event.keyCode)
                    if (handled) {
                        android.util.Log.d(
                            "ScannerKey",
                            "TriggerDown handled: keyCode=${event.keyCode}"
                        )
                        return true
                    }
                }
                KeyEvent.ACTION_UP -> {
                    // Gọi triggerUp khi thả phím, chỉ xử lý nếu được chấp nhận
                    val handled = sheetDetailFragment.onTriggerUp(event.keyCode)
                    if (handled) {
                        android.util.Log.d(
                            "ScannerKey",
                            "TriggerUp handled: keyCode=${event.keyCode}"
                        )
                        return true
                    }
                }
            }
        }

        return super.dispatchKeyEvent(event)
    }
}

