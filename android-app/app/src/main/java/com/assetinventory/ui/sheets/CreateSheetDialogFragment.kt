package com.assetinventory.ui.sheets

import android.app.Dialog
import android.os.Bundle
import android.widget.Toast
import androidx.fragment.app.DialogFragment
import androidx.lifecycle.lifecycleScope
import androidx.core.widget.addTextChangedListener
import com.assetinventory.data.api.RetrofitClient
import com.assetinventory.data.models.InventorySheet
import com.assetinventory.databinding.DialogCreateSheetBinding
import com.assetinventory.utils.PreferencesHelper
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import com.google.gson.Gson
import kotlinx.coroutines.launch

class CreateSheetDialogFragment(
    private val onSheetCreated: (InventorySheet) -> Unit
) : DialogFragment() {
    
    private var _binding: DialogCreateSheetBinding? = null
    private val binding get() = _binding!!
    
    private var factories = listOf<String>()
    private var areas: List<String> = emptyList()
    private var departments: List<com.assetinventory.data.models.Department> = emptyList()
    private var areaQuery: String = ""
    private var departmentQuery: String = ""
    
    private val selectedAreas = mutableSetOf<String>()
    private val selectedDepartments = mutableSetOf<String>()
    
    override fun onCreateDialog(savedInstanceState: Bundle?): Dialog {
        _binding = DialogCreateSheetBinding.inflate(layoutInflater)
        
        val dialog = MaterialAlertDialogBuilder(requireContext())
            .setView(binding.root)
            .setTitle("Tạo phiếu kiểm kê mới")
            .setPositiveButton("Tạo", null)
            .setNegativeButton("Hủy", null)
            .create()
        
        dialog.setOnShowListener {
            loadFactories()
            
            binding.etSearchArea.addTextChangedListener {
                areaQuery = it?.toString().orEmpty()
                updateSelectionUI()
            }
            binding.etSearchDepartment.addTextChangedListener {
                departmentQuery = it?.toString().orEmpty()
                updateSelectionUI()
            }

            binding.spinnerFactory.onItemSelectedListener = object : android.widget.AdapterView.OnItemSelectedListener {
                override fun onItemSelected(parent: android.widget.AdapterView<*>?, view: android.view.View?, position: Int, id: Long) {
                    if (position > 0) {
                        val factory = factories[position - 1]
                        loadMetaByFactory(factory)
                    } else {
                        areas = emptyList()
                        departments = emptyList()
                        selectedAreas.clear()
                        selectedDepartments.clear()
                        updateSelectionUI()
                    }
                }
                override fun onNothingSelected(parent: android.widget.AdapterView<*>?) {}
            }
            
            dialog.getButton(android.app.AlertDialog.BUTTON_POSITIVE).setOnClickListener {
                createSheet()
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
                    
                    // Populate spinner
                    val factoryNames = listOf("-- Chọn nhà máy --") + factories
                    binding.spinnerFactory.adapter = android.widget.ArrayAdapter(
                        requireContext(),
                        android.R.layout.simple_spinner_item,
                        factoryNames
                    ).apply {
                        setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item)
                    }
                }
            } catch (e: Exception) {
                Toast.makeText(requireContext(), "Lỗi tải danh sách nhà máy", Toast.LENGTH_SHORT).show()
            }
        }
    }
    
    private fun loadMetaByFactory(factory: String) {
        lifecycleScope.launch {
            try {
                val response = RetrofitClient.apiService.getMetaByFactory(factory)
                if (response.isSuccessful && response.body() != null) {
                    val meta = response.body()!!
                    areas = meta.areas ?: emptyList()
                    departments = meta.departments ?: emptyList()
                    selectedAreas.clear()
                    selectedDepartments.clear()
                    areaQuery = ""
                    departmentQuery = ""
                    binding.etSearchArea.setText("")
                    binding.etSearchDepartment.setText("")
                    updateSelectionUI()
                }
            } catch (e: Exception) {
                Toast.makeText(requireContext(), "Lỗi tải thông tin", Toast.LENGTH_SHORT).show()
            }
        }
    }
    
    private fun updateSelectionUI() {
        // Update areas list
        binding.layoutAreas.removeAllViews()
        val filteredAreas = if (areaQuery.isBlank()) areas else areas.filter { it.contains(areaQuery, ignoreCase = true) }
        filteredAreas.forEach { area ->
            val checkBox = android.widget.CheckBox(requireContext()).apply {
                text = area
                isChecked = selectedAreas.contains(area)
                setOnCheckedChangeListener { _, isChecked ->
                    if (isChecked) {
                        selectedAreas.add(area)
                    } else {
                        selectedAreas.remove(area)
                    }
                }
            }
            binding.layoutAreas.addView(checkBox)
        }
        
        // Update departments list
        binding.layoutDepartments.removeAllViews()
        val filteredDepartments = if (departmentQuery.isBlank()) departments else departments.filter { dept ->
            dept.code.contains(departmentQuery, ignoreCase = true) || dept.name.contains(departmentQuery, ignoreCase = true)
        }
        filteredDepartments.forEach { dept ->
            val checkBox = android.widget.CheckBox(requireContext()).apply {
                text = "${dept.code} - ${dept.name}"
                isChecked = selectedDepartments.contains(dept.code)
                setOnCheckedChangeListener { _, isChecked ->
                    if (isChecked) {
                        selectedDepartments.add(dept.code)
                    } else {
                        selectedDepartments.remove(dept.code)
                    }
                }
            }
            binding.layoutDepartments.addView(checkBox)
        }
    }
    
    private fun createSheet() {
        val sheetCode = binding.etSheetCode.text.toString().trim()
        val name = binding.etName.text.toString().trim()
        val factoryIndex = binding.spinnerFactory.selectedItemPosition
        
        if (sheetCode.isEmpty() || name.isEmpty()) {
            Toast.makeText(requireContext(), "Vui lòng nhập mã phiếu và tên phiếu", Toast.LENGTH_SHORT).show()
            return
        }
        
        if (factoryIndex == 0) {
            Toast.makeText(requireContext(), "Vui lòng chọn nhà máy", Toast.LENGTH_SHORT).show()
            return
        }
        
        if (selectedAreas.isEmpty() && selectedDepartments.isEmpty()) {
            Toast.makeText(requireContext(), "Vui lòng chọn ít nhất 1 khu vực hoặc 1 bộ phận", Toast.LENGTH_SHORT).show()
            return
        }
        
        val factory = factories[factoryIndex - 1]
        val note = binding.etNote.text.toString().trim()
        val user = PreferencesHelper.getUser()
        
        val request = com.assetinventory.data.api.CreateSheetRequest(
            sheetCode = sheetCode,
            name = name,
            factoryShortName = factory,
            areas = selectedAreas.toList(),
            departments = selectedDepartments.toList(),
            createdBy = user?.username,
            note = note.takeIf { it.isNotEmpty() }
        )
        
        lifecycleScope.launch {
            try {
                val response = RetrofitClient.apiService.createSheet(request)
                
                if (response.isSuccessful && response.body() != null) {
                    Toast.makeText(requireContext(), "Tạo phiếu thành công", Toast.LENGTH_SHORT).show()
                    onSheetCreated(response.body()!!)
                    dismiss()
                } else {
                    val errorBody = response.errorBody()?.string()
                    val errorMessage = try {
                        val errorJson = Gson().fromJson(errorBody, Map::class.java)
                        errorJson["message"]?.toString() ?: "Lỗi tạo phiếu"
                    } catch (e: Exception) {
                        errorBody ?: "Lỗi tạo phiếu"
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

