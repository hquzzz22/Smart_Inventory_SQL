package com.assetinventory.ui.sheets

import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.Toast
import androidx.fragment.app.Fragment
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.LinearLayoutManager
import com.assetinventory.data.api.RetrofitClient
import com.assetinventory.data.models.InventorySheet
import com.assetinventory.databinding.FragmentSheetListBinding
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import kotlinx.coroutines.launch

class SheetListFragment : Fragment() {
    private var _binding: FragmentSheetListBinding? = null
    private val binding get() = _binding!!
    
    private lateinit var sheetAdapter: SheetAdapter
    private val sheets = mutableListOf<InventorySheet>()
    private var factories = listOf<String>()
    private var selectedFactory: String? = null
    
    override fun onCreateView(
        inflater: LayoutInflater,
        container: ViewGroup?,
        savedInstanceState: Bundle?
    ): View {
        _binding = FragmentSheetListBinding.inflate(inflater, container, false)
        return binding.root
    }
    
    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)
        
        setupRecyclerView()
        setupListeners()
        loadFactories()
        loadSheets()
    }
    
    private fun setupRecyclerView() {
        sheetAdapter = SheetAdapter(sheets) { sheet ->
            // Navigate to sheet detail
            (activity as? com.assetinventory.ui.main.MainActivity)?.let { mainActivity ->
                mainActivity.replaceFragment(SheetDetailFragment.newInstance(sheet._id!!), addToBackStack = true)
            }
        }
        
        binding.recyclerViewSheets.apply {
            layoutManager = LinearLayoutManager(requireContext())
            adapter = sheetAdapter
        }
    }
    
    private fun setupListeners() {
        binding.fabAddSheet.setOnClickListener {
            showCreateSheetDialog()
        }
        
        binding.swipeRefresh.setOnRefreshListener {
            loadSheets()
        }
        
        binding.btnSearch.setOnClickListener {
            val keyword = binding.etSearch.text.toString().trim()
            searchSheets(keyword)
        }
        
        // Factory filter click
        binding.etFactory.setOnClickListener {
            showFactorySelectionDialog()
        }
    }
    
    private fun loadFactories() {
        lifecycleScope.launch {
            try {
                val response = RetrofitClient.apiService.getFactories()
                if (response.isSuccessful && response.body() != null) {
                    factories = response.body()!!.factories
                }
            } catch (e: Exception) {
                // Silent fail, factories list will be empty
            }
        }
    }
    
    private fun showFactorySelectionDialog() {
        val factoryOptions = listOf("Tất cả nhà máy") + factories
        val currentSelection = if (selectedFactory == null) 0 else factories.indexOf(selectedFactory) + 1
        
        MaterialAlertDialogBuilder(requireContext())
            .setTitle("Chọn nhà máy")
            .setSingleChoiceItems(factoryOptions.toTypedArray(), currentSelection) { dialog, which ->
                if (which == 0) {
                    selectedFactory = null
                    binding.etFactory.setText("Tất cả nhà máy")
                } else {
                    selectedFactory = factories[which - 1]
                    binding.etFactory.setText(selectedFactory)
                }
                dialog.dismiss()
                // Reload sheets with new filter
                val keyword = binding.etSearch.text.toString().trim()
                if (keyword.isNotEmpty()) {
                    searchSheets(keyword)
                } else {
                    loadSheets()
                }
            }
            .setNegativeButton("Hủy", null)
            .show()
    }
    
    private fun loadSheets() {
        binding.progressBar.visibility = View.VISIBLE
        binding.swipeRefresh.isRefreshing = true
        
        lifecycleScope.launch {
            try {
                val response = if (selectedFactory != null) {
                    RetrofitClient.apiService.searchSheets(factory = selectedFactory, keyword = null)
                } else {
                    RetrofitClient.apiService.getSheets()
                }
                
                if (response.isSuccessful && response.body() != null) {
                    sheets.clear()
                    sheets.addAll(response.body()!!)
                    sheetAdapter.notifyDataSetChanged()
                    
                    if (sheets.isEmpty()) {
                        binding.tvEmpty.visibility = View.VISIBLE
                        binding.recyclerViewSheets.visibility = View.GONE
                    } else {
                        binding.tvEmpty.visibility = View.GONE
                        binding.recyclerViewSheets.visibility = View.VISIBLE
                    }
                } else {
                    Toast.makeText(requireContext(), "Lỗi tải danh sách phiếu", Toast.LENGTH_SHORT).show()
                }
            } catch (e: Exception) {
                Toast.makeText(requireContext(), "Lỗi: ${e.message}", Toast.LENGTH_SHORT).show()
            } finally {
                binding.progressBar.visibility = View.GONE
                binding.swipeRefresh.isRefreshing = false
            }
        }
    }
    
    private fun searchSheets(keyword: String) {
        binding.progressBar.visibility = View.VISIBLE
        
        lifecycleScope.launch {
            try {
                val response = if (keyword.isNotEmpty() || selectedFactory != null) {
                    RetrofitClient.apiService.searchSheets(
                        factory = selectedFactory,
                        keyword = if (keyword.isNotEmpty()) keyword else null
                    )
                } else {
                    RetrofitClient.apiService.getSheets()
                }
                
                if (response.isSuccessful && response.body() != null) {
                    sheets.clear()
                    sheets.addAll(response.body()!!)
                    sheetAdapter.notifyDataSetChanged()
                    
                    if (sheets.isEmpty()) {
                        binding.tvEmpty.visibility = View.VISIBLE
                        binding.recyclerViewSheets.visibility = View.GONE
                    } else {
                        binding.tvEmpty.visibility = View.GONE
                        binding.recyclerViewSheets.visibility = View.VISIBLE
                    }
                }
            } catch (e: Exception) {
                Toast.makeText(requireContext(), "Lỗi: ${e.message}", Toast.LENGTH_SHORT).show()
            } finally {
                binding.progressBar.visibility = View.GONE
            }
        }
    }
    
    private fun showCreateSheetDialog() {
        // Navigate to CreateSheetFragment instead of dialog
        (activity as? com.assetinventory.ui.main.MainActivity)?.let { mainActivity ->
            mainActivity.replaceFragment(CreateSheetFragment(), addToBackStack = true)
        }
    }
    
    override fun onDestroyView() {
        super.onDestroyView()
        _binding = null
    }
}






















