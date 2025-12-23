package com.assetinventory.ui.assets

import android.app.Dialog
import android.os.Bundle
import android.widget.Toast
import androidx.fragment.app.DialogFragment
import androidx.lifecycle.lifecycleScope
import com.assetinventory.data.api.RetrofitClient
import com.assetinventory.data.models.Asset
import com.assetinventory.databinding.DialogAssetFormBinding
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import com.google.gson.Gson
import kotlinx.coroutines.launch

class AssetFormDialogFragment(
    private val asset: Asset?,
    private val onSaveSuccess: () -> Unit
) : DialogFragment() {
    
    private var _binding: DialogAssetFormBinding? = null
    private val binding get() = _binding!!
    
    private var factories = listOf<String>()
    
    override fun onCreateDialog(savedInstanceState: Bundle?): Dialog {
        _binding = DialogAssetFormBinding.inflate(layoutInflater)
        
        val dialog = MaterialAlertDialogBuilder(requireContext())
            .setView(binding.root)
            .setTitle(if (asset == null) "Thêm tài sản mới" else "Cập nhật tài sản")
            .setPositiveButton("Lưu", null)
            .setNegativeButton("Hủy", null)
            .create()
        
        dialog.setOnShowListener {
            loadFactories()
            if (asset != null) {
                populateForm(asset)
            }
            
            dialog.getButton(android.app.AlertDialog.BUTTON_POSITIVE).setOnClickListener {
                saveAsset()
            }
        }
        
        return dialog
    }
    
    private fun loadFactories() {
        lifecycleScope.launch {
            try {
                val response = RetrofitClient.apiService.getFactories()
                if (response.isSuccessful && response.body() != null) {
                    factories = response.body()!!.factories
                    // Có thể populate spinner với factories nếu cần
                }
            } catch (e: Exception) {
                // Ignore
            }
        }
    }
    
    private fun populateForm(asset: Asset) {
        binding.apply {
            etFactory.setText(asset.factoryShortName ?: "")
            etDepartmentCode.setText(asset.departmentCode ?: "")
            etDepartmentName.setText(asset.departmentNameZh ?: "")
            etArea.setText(asset.area ?: "")
            etAssetCode.setText(asset.assetCode)
            etAssetName.setText(asset.assetName)
            etEpc.setText(asset.epc ?: "")
            etPartNumber.setText(asset.partNumber ?: "")
            etSpecification.setText(asset.specification ?: "")
            etStatus.setText(asset.assetStatus ?: "")
            etSource.setText(asset.assetSource ?: "")
            etPurchaseDate.setText(asset.purchaseDate ?: "")
            etOriginalValue.setText(asset.originalValue ?: "")
            etCurrency.setText(asset.currency ?: "")
            etManufacturer.setText(asset.manufacturer ?: "")
        }
    }
    
    private fun saveAsset() {
        val assetCode = binding.etAssetCode.text.toString().trim()
        val assetName = binding.etAssetName.text.toString().trim()
        
        if (assetCode.isEmpty() || assetName.isEmpty()) {
            Toast.makeText(requireContext(), "Vui lòng nhập mã và tên tài sản", Toast.LENGTH_SHORT).show()
            return
        }
        
        val assetData = Asset(
            _id = asset?._id,
            factoryShortName = binding.etFactory.text.toString().trim().takeIf { it.isNotEmpty() },
            departmentCode = binding.etDepartmentCode.text.toString().trim().takeIf { it.isNotEmpty() },
            departmentNameZh = binding.etDepartmentName.text.toString().trim().takeIf { it.isNotEmpty() },
            area = binding.etArea.text.toString().trim().takeIf { it.isNotEmpty() },
            assetCode = assetCode,
            assetName = assetName,
            epc = binding.etEpc.text.toString().trim().takeIf { it.isNotEmpty() },
            partNumber = binding.etPartNumber.text.toString().trim().takeIf { it.isNotEmpty() },
            specification = binding.etSpecification.text.toString().trim().takeIf { it.isNotEmpty() },
            assetStatus = binding.etStatus.text.toString().trim().takeIf { it.isNotEmpty() },
            assetSource = binding.etSource.text.toString().trim().takeIf { it.isNotEmpty() },
            purchaseDate = binding.etPurchaseDate.text.toString().trim().takeIf { it.isNotEmpty() },
            originalValue = binding.etOriginalValue.text.toString().trim().takeIf { it.isNotEmpty() },
            currency = binding.etCurrency.text.toString().trim().takeIf { it.isNotEmpty() },
            manufacturer = binding.etManufacturer.text.toString().trim().takeIf { it.isNotEmpty() }
        )
        
        lifecycleScope.launch {
            try {
                val response = if (asset == null) {
                    RetrofitClient.apiService.createAsset(assetData)
                } else {
                    RetrofitClient.apiService.updateAsset(asset._id!!, assetData)
                }
                
                if (response.isSuccessful) {
                    Toast.makeText(requireContext(), "Lưu thành công", Toast.LENGTH_SHORT).show()
                    onSaveSuccess()
                    dismiss()
                } else {
                    val errorBody = response.errorBody()?.string()
                    val errorMessage = try {
                        val errorJson = Gson().fromJson(errorBody, Map::class.java)
                        errorJson["message"]?.toString() ?: "Lỗi lưu tài sản"
                    } catch (e: Exception) {
                        errorBody ?: "Lỗi lưu tài sản"
                    }
                    Toast.makeText(requireContext(), errorMessage, Toast.LENGTH_SHORT).show()
                }
            } catch (e: Exception) {
                Toast.makeText(requireContext(), "Lỗi: ${e.message}", Toast.LENGTH_SHORT).show()
            }
        }
    }
    
    override fun onDestroyView() {
        super.onDestroyView()
        _binding = null
    }
}

