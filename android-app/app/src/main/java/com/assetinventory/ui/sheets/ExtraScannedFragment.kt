package com.assetinventory.ui.sheets

import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.fragment.app.Fragment
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.LinearLayoutManager
import com.assetinventory.R
import com.assetinventory.data.api.RetrofitClient
import com.assetinventory.data.models.ExtraScanned
import com.assetinventory.databinding.FragmentExtraScannedBinding
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import kotlinx.coroutines.launch

class ExtraScannedFragment : Fragment() {
    private var _binding: FragmentExtraScannedBinding? = null
    private val binding get() = _binding!!
    
    private lateinit var adapter: ExtraScannedAdapter
    private val items = mutableListOf<ExtraScanned>()
    private var sheetId: String? = null
    
    companion object {
        fun newInstance(sheetId: String): ExtraScannedFragment {
            return ExtraScannedFragment().apply {
                arguments = Bundle().apply {
                    putString("sheetId", sheetId)
                }
            }
        }
    }
    
    override fun onCreateView(
        inflater: LayoutInflater,
        container: ViewGroup?,
        savedInstanceState: Bundle?
    ): View {
        _binding = FragmentExtraScannedBinding.inflate(inflater, container, false)
        return binding.root
    }
    
    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)
        
        sheetId = arguments?.getString("sheetId")
        
        if (sheetId == null) {
            Toast.makeText(requireContext(), "Lỗi: Không có ID phiếu", Toast.LENGTH_SHORT).show()
            requireActivity().onBackPressedDispatcher.onBackPressed()
            return
        }
        
        setupToolbar()
        setupRecyclerView()
        setupListeners()
        loadExtraScanned()
    }
    
    private fun setupToolbar() {
        (activity as? AppCompatActivity)?.supportActionBar?.apply {
            setDisplayHomeAsUpEnabled(true)
            title = "SHINGTAK"
        }
    }
    
    private fun setupRecyclerView() {
        adapter = ExtraScannedAdapter(items) { item ->
            showDeleteConfirmDialog(item)
        }
        
        binding.recyclerViewExtraScanned.apply {
            layoutManager = LinearLayoutManager(requireContext())
            adapter = this@ExtraScannedFragment.adapter
        }
    }
    
    private fun setupListeners() {
        binding.swipeRefresh.setOnRefreshListener {
            loadExtraScanned()
        }
        
        binding.btnSearch.setOnClickListener {
            loadExtraScanned()
        }
        
        binding.fabDeleteAll.setOnClickListener {
            showDeleteAllConfirmDialog()
        }
    }
    
    private fun loadExtraScanned() {
        val currentSheetId = sheetId ?: return
        
        binding.progressBar.visibility = View.VISIBLE
        binding.swipeRefresh.isRefreshing = true
        
        viewLifecycleOwner.lifecycleScope.launch {
            try {
                val search = binding.etSearch.text.toString().trim().takeIf { it.isNotEmpty() }
                
                // Lấy tất cả quét thừa với limit lớn (không cần phân trang ở màn riêng này)
                val response = RetrofitClient.apiService.getExtraScanned(
                    sheetId = currentSheetId,
                    search = search,
                    page = 1,
                    limit = 1000
                )
                
                if (response.isSuccessful && response.body() != null) {
                    val body = response.body()!!
                    val list = body.data
                    items.clear()
                    items.addAll(list)
                    adapter.updateList(list)
                    // Tổng số bản ghi dựa trên pagination.total
                    updateTotalCount(body.pagination.total)
                    
                    if (list.isEmpty()) {
                        binding.tvEmpty.visibility = View.VISIBLE
                        binding.recyclerViewExtraScanned.visibility = View.GONE
                    } else {
                        binding.tvEmpty.visibility = View.GONE
                        binding.recyclerViewExtraScanned.visibility = View.VISIBLE
                    }
                } else {
                    val errorMsg = response.errorBody()?.string() ?: "Lỗi tải danh sách quét thừa"
                    Toast.makeText(requireContext(), errorMsg, Toast.LENGTH_SHORT).show()
                    updateEmptyView(true)
                }
            } catch (e: Exception) {
                Toast.makeText(requireContext(), "Lỗi: ${e.message}", Toast.LENGTH_SHORT).show()
                updateEmptyView(true)
            } finally {
                binding.progressBar.visibility = View.GONE
                binding.swipeRefresh.isRefreshing = false
            }
        }
    }
    
    private fun updateTotalCount(count: Int) {
        binding.tvTotalCount.text = "Tổng số: $count"
    }
    
    private fun updateEmptyView(isEmpty: Boolean) {
        if (isEmpty) {
            binding.tvEmpty.visibility = View.VISIBLE
            binding.recyclerViewExtraScanned.visibility = View.GONE
        } else {
            binding.tvEmpty.visibility = View.GONE
            binding.recyclerViewExtraScanned.visibility = View.VISIBLE
        }
    }
    
    private fun showDeleteConfirmDialog(item: ExtraScanned) {
        MaterialAlertDialogBuilder(requireContext())
            .setTitle(R.string.confirm_delete_extra_scanned_title)
            .setMessage(getString(R.string.confirm_delete_extra_scanned_message) + "\n${item.assetCode} - ${item.assetName}")
            .setPositiveButton(R.string.delete) { _, _ ->
                deleteExtraScanned(item)
            }
            .setNegativeButton(R.string.cancel, null)
            .show()
    }
    
    private fun showDeleteAllConfirmDialog() {
        if (items.isEmpty()) {
            Toast.makeText(requireContext(), "Không có dữ liệu để xóa", Toast.LENGTH_SHORT).show()
            return
        }
        
        MaterialAlertDialogBuilder(requireContext())
            .setTitle(R.string.confirm_delete_extra_scanned_title)
            .setMessage(getString(R.string.confirm_delete_all_extra_scanned_message))
            .setPositiveButton(R.string.delete) { _, _ ->
                deleteAllExtraScanned()
            }
            .setNegativeButton(R.string.cancel, null)
            .show()
    }
    
    private fun deleteExtraScanned(item: ExtraScanned) {
        val currentSheetId = sheetId ?: return
        
        binding.progressBar.visibility = View.VISIBLE
        
        viewLifecycleOwner.lifecycleScope.launch {
            try {
                val response = RetrofitClient.apiService.deleteExtraScanned(
                    sheetId = currentSheetId,
                    assetId = item.id
                )
                
                if (response.isSuccessful) {
                    adapter.removeItem(item)
                    val index = items.indexOfFirst { it.id == item.id }
                    if (index >= 0) {
                        items.removeAt(index)
                    }
                    updateTotalCount(items.size)
                    Toast.makeText(requireContext(), "Đã xóa thành công", Toast.LENGTH_SHORT).show()
                    
                    if (items.isEmpty()) {
                        updateEmptyView(true)
                    }
                } else {
                    val errorMsg = response.errorBody()?.string() ?: "Lỗi xóa: ${response.code()}"
                    Toast.makeText(requireContext(), errorMsg, Toast.LENGTH_SHORT).show()
                }
            } catch (e: Exception) {
                Toast.makeText(requireContext(), "Lỗi: ${e.message}", Toast.LENGTH_SHORT).show()
            } finally {
                binding.progressBar.visibility = View.GONE
            }
        }
    }
    
    private fun deleteAllExtraScanned() {
        val currentSheetId = sheetId ?: return
        
        binding.progressBar.visibility = View.VISIBLE
        
        viewLifecycleOwner.lifecycleScope.launch {
            try {
                val response = RetrofitClient.apiService.deleteAllExtraScanned(
                    sheetId = currentSheetId
                )
                
                if (response.isSuccessful) {
                    items.clear()
                    adapter.updateList(emptyList())
                    updateTotalCount(0)
                    updateEmptyView(true)
                    Toast.makeText(requireContext(), "Đã xóa tất cả thành công", Toast.LENGTH_SHORT).show()
                } else {
                    val errorMsg = response.errorBody()?.string() ?: "Lỗi xóa: ${response.code()}"
                    Toast.makeText(requireContext(), errorMsg, Toast.LENGTH_SHORT).show()
                }
            } catch (e: Exception) {
                Toast.makeText(requireContext(), "Lỗi: ${e.message}", Toast.LENGTH_SHORT).show()
            } finally {
                binding.progressBar.visibility = View.GONE
            }
        }
    }
    
    override fun onDestroyView() {
        super.onDestroyView()
        _binding = null
    }
}

