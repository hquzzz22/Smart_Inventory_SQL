package com.assetinventory.ui.assets

import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.Toast
import androidx.fragment.app.Fragment
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.LinearLayoutManager
import com.assetinventory.data.api.RetrofitClient
import com.assetinventory.data.models.Asset
import com.assetinventory.databinding.FragmentAssetListBinding
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import com.google.gson.Gson
import kotlinx.coroutines.launch

class AssetListFragment : Fragment() {
    private var _binding: FragmentAssetListBinding? = null
    private val binding get() = _binding!!
    
    private lateinit var assetAdapter: AssetAdapter
    private val assets = mutableListOf<Asset>()
    
    override fun onCreateView(
        inflater: LayoutInflater,
        container: ViewGroup?,
        savedInstanceState: Bundle?
    ): View {
        _binding = FragmentAssetListBinding.inflate(inflater, container, false)
        return binding.root
    }
    
    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)
        
        setupRecyclerView()
        setupListeners()
        loadAssets()
    }
    
    private fun setupRecyclerView() {
        assetAdapter = AssetAdapter(assets) { asset ->
            // Xử lý click vào asset
            showAssetDetail(asset)
        }
        
        binding.recyclerViewAssets.apply {
            layoutManager = LinearLayoutManager(requireContext())
            adapter = assetAdapter
        }
    }
    
    private fun setupListeners() {
        binding.fabAddAsset.setOnClickListener {
            showAddAssetDialog()
        }
        
        binding.swipeRefresh.setOnRefreshListener {
            loadAssets()
        }
        
        binding.btnSearch.setOnClickListener {
            val searchQuery = binding.etSearch.text.toString().trim()
            loadAssets(searchQuery)
        }
    }
    
    private fun loadAssets(search: String? = null) {
        // Guard when view is destroyed
        val startBinding = _binding ?: return
        startBinding.progressBar.visibility = View.VISIBLE
        startBinding.swipeRefresh.isRefreshing = true
        
        viewLifecycleOwner.lifecycleScope.launch {
            try {
                val b = _binding ?: return@launch
                val response = RetrofitClient.apiService.getAssets(
                    page = 1,
                    limit = 100,
                    search = search
                )
                
                if (!isAdded) return@launch

                if (response.isSuccessful && response.body() != null) {
                    val responseBody = response.body()!!
                    assets.clear()
                    assets.addAll(responseBody.assets)
                    assetAdapter.notifyDataSetChanged()
                    
                    if (assets.isEmpty()) {
                        b.tvEmpty.visibility = View.VISIBLE
                        b.recyclerViewAssets.visibility = View.GONE
                    } else {
                        b.tvEmpty.visibility = View.GONE
                        b.recyclerViewAssets.visibility = View.VISIBLE
                    }
                } else {
                    val errorBody = response.errorBody()?.string()
                    context?.let {
                        Toast.makeText(it, "Lỗi tải danh sách: $errorBody", Toast.LENGTH_SHORT).show()
                    }
                }
            } catch (e: Exception) {
                if (isAdded) {
                    context?.let {
                        Toast.makeText(it, "Lỗi: ${e.message}", Toast.LENGTH_SHORT).show()
                    }
                }
            } finally {
                _binding?.let { b ->
                    b.progressBar.visibility = View.GONE
                    b.swipeRefresh.isRefreshing = false
                }
            }
        }
    }
    
    private fun showAssetDetail(asset: Asset) {
        MaterialAlertDialogBuilder(requireContext())
            .setTitle(asset.assetName)
            .setMessage(
                "Mã tài sản: ${asset.assetCode}\n" +
                "Nhà máy: ${asset.factoryShortName ?: "N/A"}\n" +
                "Bộ phận: ${asset.departmentNameZh ?: "N/A"}\n" +
                "Khu vực: ${asset.area ?: "N/A"}\n" +
                "Trạng thái: ${asset.assetStatus ?: "N/A"}"
            )
            .setPositiveButton("Sửa") { _, _ ->
                showEditAssetDialog(asset)
            }
            .setNegativeButton("Xóa") { _, _ ->
                deleteAsset(asset)
            }
            .setNeutralButton("Đóng", null)
            .show()
    }
    
    private fun showAddAssetDialog() {
        val dialog = AssetFormDialogFragment(null) {
            loadAssets()
        }
        dialog.show(parentFragmentManager, "AddAssetDialog")
    }
    
    private fun showEditAssetDialog(asset: Asset) {
        val dialog = AssetFormDialogFragment(asset) {
            loadAssets()
        }
        dialog.show(parentFragmentManager, "EditAssetDialog")
    }
    
    private fun deleteAsset(asset: Asset) {
        if (asset._id == null) return
        
        MaterialAlertDialogBuilder(requireContext())
            .setTitle("Xác nhận xóa")
            .setMessage("Bạn có chắc chắn muốn xóa tài sản này?")
            .setPositiveButton("Xóa") { _, _ ->
                viewLifecycleOwner.lifecycleScope.launch {
                    try {
                        val response = RetrofitClient.apiService.deleteAsset(asset._id!!)
                        if (response.isSuccessful) {
                            val message = response.body()?.message ?: "Xóa thành công"
                            Toast.makeText(requireContext(), message, Toast.LENGTH_SHORT).show()
                            loadAssets()
                        } else {
                            val errorBody = response.errorBody()?.string()
                            val errorMessage = try {
                                val errorJson = Gson().fromJson(errorBody, Map::class.java)
                                errorJson["message"]?.toString() ?: "Lỗi xóa tài sản"
                            } catch (e: Exception) {
                                errorBody ?: "Lỗi xóa tài sản"
                            }
                            Toast.makeText(requireContext(), errorMessage, Toast.LENGTH_SHORT).show()
                        }
                    } catch (e: Exception) {
                        Toast.makeText(requireContext(), "Lỗi: ${e.message}", Toast.LENGTH_SHORT).show()
                    }
                }
            }
            .setNegativeButton("Hủy", null)
            .show()
    }
    
    override fun onDestroyView() {
        super.onDestroyView()
        _binding = null
    }
}

