package com.assetinventory.ui.sheets

import android.os.Bundle
import android.text.Editable
import android.text.TextWatcher
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.AdapterView
import android.widget.ArrayAdapter
import android.widget.CheckBox
import android.widget.Toast
import androidx.fragment.app.Fragment
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.LinearLayoutManager
import com.assetinventory.data.api.RetrofitClient
import com.assetinventory.data.models.InventorySheet
import com.assetinventory.databinding.FragmentCreateSheetBinding
import com.assetinventory.utils.PreferencesHelper
import com.google.gson.Gson
import kotlinx.coroutines.launch

class CreateSheetFragment : Fragment() {
    
    private var _binding: FragmentCreateSheetBinding? = null
    private val binding get() = _binding!!
    
    private var factories = listOf<String>()
    private var areas: List<String> = emptyList()
    private var departments: List<com.assetinventory.data.models.Department> = emptyList()
    private var users: List<com.assetinventory.data.models.User> = emptyList()
    
    private var areaQuery: String = ""
    private var departmentQuery: String = ""
    private var userQuery: String = ""
    
    private val selectedAreas = mutableSetOf<String>()
    private val selectedDepartments = mutableSetOf<String>()
    private val selectedUserIds = mutableSetOf<String>()
    
    private var isLoading = false
    
    override fun onCreateView(
        inflater: LayoutInflater,
        container: ViewGroup?,
        savedInstanceState: Bundle?
    ): View {
        _binding = FragmentCreateSheetBinding.inflate(inflater, container, false)
        return binding.root
    }
    
    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)
        
        setupUI()
        loadInitialData()
    }
    
    private fun setupUI() {
        // Setup back button
        binding.btnBack.setOnClickListener {
            requireActivity().onBackPressed()
        }
        
        // Setup search listeners
        binding.etSearchArea.addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {}
            override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {
                areaQuery = s?.toString().orEmpty()
                updateAreasUI()
            }
            override fun afterTextChanged(s: Editable?) {}
        })
        
        binding.etSearchDepartment.addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {}
            override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {
                departmentQuery = s?.toString().orEmpty()
                updateDepartmentsUI()
            }
            override fun afterTextChanged(s: Editable?) {}
        })
        
        binding.etSearchUser.addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {}
            override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {
                userQuery = s?.toString().orEmpty()
                updateUsersUI()
            }
            override fun afterTextChanged(s: Editable?) {}
        })
        
        // Setup factory spinner
        binding.spinnerFactory.onItemSelectedListener = object : AdapterView.OnItemSelectedListener {
            override fun onItemSelected(parent: AdapterView<*>?, view: View?, position: Int, id: Long) {
                if (position > 0) {
                    val factory = factories[position - 1]
                    loadMetaByFactory(factory)
                } else {
                    areas = emptyList()
                    departments = emptyList()
                    selectedAreas.clear()
                    selectedDepartments.clear()
                    updateAreasUI()
                    updateDepartmentsUI()
                }
            }
            override fun onNothingSelected(parent: AdapterView<*>?) {}
        }
        
        // Setup select all buttons
        binding.btnSelectAllAreas.setOnClickListener {
            val filteredAreas = if (areaQuery.isBlank()) areas else areas.filter { 
                it.contains(areaQuery, ignoreCase = true) 
            }
            if (selectedAreas.size == filteredAreas.size) {
                selectedAreas.clear()
            } else {
                selectedAreas.addAll(filteredAreas)
            }
            updateAreasUI()
        }
        
        binding.btnSelectAllDepartments.setOnClickListener {
            val filteredDepts = if (departmentQuery.isBlank()) departments else departments.filter { dept ->
                dept.code.contains(departmentQuery, ignoreCase = true) || 
                dept.name.contains(departmentQuery, ignoreCase = true)
            }
            val deptCodes = filteredDepts.map { it.code }.toSet()
            if (selectedDepartments == deptCodes) {
                selectedDepartments.clear()
            } else {
                selectedDepartments.addAll(deptCodes)
            }
            updateDepartmentsUI()
        }
        
        // Setup submit button
        binding.btnCreate.setOnClickListener {
            createSheet()
        }
        
        // Setup cancel button
        binding.btnCancel.setOnClickListener {
            requireActivity().onBackPressed()
        }
    }
    
    private fun loadInitialData() {
        loadFactories()
        loadUsers()
    }
    
    private fun loadFactories() {
        lifecycleScope.launch {
            try {
                binding.progressBar.visibility = View.VISIBLE
                val response = RetrofitClient.apiService.getFactories()
                if (response.isSuccessful && response.body() != null) {
                    factories = response.body()!!.factories
                    
                    val factoryNames = listOf("-- Chọn nhà máy --") + factories
                    binding.spinnerFactory.adapter = ArrayAdapter(
                        requireContext(),
                        android.R.layout.simple_spinner_item,
                        factoryNames
                    ).apply {
                        setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item)
                    }
                } else {
                    Toast.makeText(requireContext(), "Lỗi tải danh sách nhà máy", Toast.LENGTH_SHORT).show()
                }
            } catch (e: Exception) {
                Toast.makeText(requireContext(), "Lỗi: ${e.message}", Toast.LENGTH_SHORT).show()
            } finally {
                binding.progressBar.visibility = View.GONE
            }
        }
    }
    
    private fun loadUsers() {
        lifecycleScope.launch {
            try {
                val response = RetrofitClient.apiService.getAllUsers()
                if (response.isSuccessful && response.body() != null) {
                    // Filter only active users with checker or admin role
                    users = response.body()!!.filter { user ->
                        (user.role == "checker" || user.role == "admin")
                    }
                    updateUsersUI()
                } else {
                    // If API fails (e.g., not admin), hide the entire assignments section
                    binding.cardAssignments.visibility = View.GONE
                }
            } catch (e: Exception) {
                // Silently fail - hide the entire assignments section
                binding.cardAssignments.visibility = View.GONE
            }
        }
    }
    
    private fun loadMetaByFactory(factory: String) {
        lifecycleScope.launch {
            try {
                binding.progressBar.visibility = View.VISIBLE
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
                    updateAreasUI()
                    updateDepartmentsUI()
                }
            } catch (e: Exception) {
                Toast.makeText(requireContext(), "Lỗi tải thông tin", Toast.LENGTH_SHORT).show()
            } finally {
                binding.progressBar.visibility = View.GONE
            }
        }
    }
    
    private fun updateAreasUI() {
        binding.layoutAreas.removeAllViews()
        val filteredAreas = if (areaQuery.isBlank()) areas else areas.filter { 
            it.contains(areaQuery, ignoreCase = true) 
        }
        
        filteredAreas.forEach { area ->
            val checkBox = CheckBox(requireContext()).apply {
                text = area
                isChecked = selectedAreas.contains(area)
                setOnCheckedChangeListener { _, isChecked ->
                    if (isChecked) {
                        selectedAreas.add(area)
                    } else {
                        selectedAreas.remove(area)
                    }
                    updateAreasCount()
                }
            }
            binding.layoutAreas.addView(checkBox)
        }
        
        updateAreasCount()
    }
    
    private fun updateAreasCount() {
        val count = selectedAreas.size
        binding.tvAreasCount.text = "($count đã chọn)"
    }
    
    private fun updateDepartmentsUI() {
        binding.layoutDepartments.removeAllViews()
        val filteredDepartments = if (departmentQuery.isBlank()) departments else departments.filter { dept ->
            dept.code.contains(departmentQuery, ignoreCase = true) || 
            dept.name.contains(departmentQuery, ignoreCase = true)
        }
        
        filteredDepartments.forEach { dept ->
            val checkBox = CheckBox(requireContext()).apply {
                text = "${dept.code} - ${dept.name}"
                isChecked = selectedDepartments.contains(dept.code)
                setOnCheckedChangeListener { _, isChecked ->
                    if (isChecked) {
                        selectedDepartments.add(dept.code)
                    } else {
                        selectedDepartments.remove(dept.code)
                    }
                    updateDepartmentsCount()
                }
            }
            binding.layoutDepartments.addView(checkBox)
        }
        
        updateDepartmentsCount()
    }
    
    private fun updateDepartmentsCount() {
        val count = selectedDepartments.size
        binding.tvDepartmentsCount.text = "($count đã chọn)"
    }
    
    private fun updateUsersUI() {
        binding.layoutUsers.removeAllViews()
        
        if (users.isEmpty()) {
            binding.tvUsersEmpty.visibility = View.VISIBLE
            binding.layoutUsers.visibility = View.GONE
            return
        }
        
        val filteredUsers = if (userQuery.isBlank()) {
            users
        } else {
            val queryLower = userQuery.toLowerCase()
            users.filter { user ->
                user.username.toLowerCase().contains(queryLower) ||
                user.fullName.toLowerCase().contains(queryLower) ||
                // Search by individual words in fullName
                user.fullName.split(" ").any { it.toLowerCase().contains(queryLower) }
            }
        }
        
        if (filteredUsers.isEmpty()) {
            binding.tvUsersEmpty.visibility = View.VISIBLE
            binding.layoutUsers.visibility = View.GONE
            binding.tvUsersEmpty.text = if (userQuery.isBlank()) {
                "Không có user nào"
            } else {
                "Không tìm thấy user nào với \"$userQuery\""
            }
        } else {
            binding.tvUsersEmpty.visibility = View.GONE
            binding.layoutUsers.visibility = View.VISIBLE
            
            filteredUsers.forEach { user ->
                val userId = user.mongoId ?: user.id ?: ""
                val checkBox = CheckBox(requireContext()).apply {
                    text = "${user.username} - ${user.fullName} (${user.role})"
                    isChecked = selectedUserIds.contains(userId)
                    setOnCheckedChangeListener { _, isChecked ->
                        if (isChecked) {
                            selectedUserIds.add(userId)
                        } else {
                            selectedUserIds.remove(userId)
                        }
                    }
                }
                binding.layoutUsers.addView(checkBox)
            }
        }
    }
    
    private fun createSheet() {
        if (isLoading) return
        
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
        
        // Create assignments if users are selected
        val assignments = if (selectedUserIds.isNotEmpty()) {
            selectedUserIds.map { userId ->
                com.assetinventory.data.api.SheetAssignmentRequest(
                    userId = userId,
                    areas = selectedAreas.toList(),
                    departments = selectedDepartments.toList()
                )
            }
        } else {
            null
        }
        
        val request = com.assetinventory.data.api.CreateSheetRequest(
            sheetCode = sheetCode,
            name = name,
            factoryShortName = factory,
            areas = selectedAreas.toList(),
            departments = selectedDepartments.toList(),
            createdBy = user?.username,
            note = note.takeIf { it.isNotEmpty() },
            assignments = assignments
        )
        
        isLoading = true
        binding.btnCreate.isEnabled = false
        binding.progressBar.visibility = View.VISIBLE
        
        lifecycleScope.launch {
            try {
                val response = RetrofitClient.apiService.createSheet(request)
                
                if (response.isSuccessful && response.body() != null) {
                    Toast.makeText(requireContext(), "Tạo phiếu thành công", Toast.LENGTH_SHORT).show()
                    
                    // Simply go back to sheet list
                    requireActivity().onBackPressed()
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
            } finally {
                isLoading = false
                binding.btnCreate.isEnabled = true
                binding.progressBar.visibility = View.GONE
            }
        }
    }
    
    override fun onDestroyView() {
        super.onDestroyView()
        _binding = null
    }
}

