package com.assetinventory.ui.assets

import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.Toast
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputMethodManager
import android.content.Context
import androidx.core.widget.addTextChangedListener
import androidx.fragment.app.Fragment
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.LinearLayoutManager
import com.assetinventory.data.api.RetrofitClient
import com.assetinventory.data.models.Asset
import com.assetinventory.databinding.FragmentAssetListBinding
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import com.google.gson.Gson
import retrofit2.HttpException
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.coroutines.Dispatchers

class AssetListFragment : Fragment() {
    private var _binding: FragmentAssetListBinding? = null
    private val binding get() = _binding!!
    
    private lateinit var assetAdapter: AssetAdapter
    private val assets = mutableListOf<Asset>()
    private var searchJob: Job? = null
    private var currentLoadJob: Job? = null
    
    // Pagination
    private var currentPage = 1
    private var totalPages = 1
    private var isLoadingPage = false
    private var currentSearchQuery: String? = null
    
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
            loadAssets(resetPage = true)
        }
        
        // Pagination buttons - giống SheetDetailFragment
        binding.btnPrev.setOnClickListener {
            binding.etSearch.clearFocus()
            hideKeyboard()
            if (currentPage <= 1) return@setOnClickListener
            currentPage -= 1
            binding.progressBar.visibility = View.VISIBLE
            viewLifecycleOwner.lifecycleScope.launch {
                loadAssets(resetPage = false)
            }
        }
        
        binding.btnNext.setOnClickListener {
            binding.etSearch.clearFocus()
            hideKeyboard()
            if (currentPage >= totalPages) return@setOnClickListener
            currentPage += 1
            binding.progressBar.visibility = View.VISIBLE
            viewLifecycleOwner.lifecycleScope.launch {
                loadAssets(resetPage = false)
            }
        }
        
        // Lắng nghe thay đổi text để hiển thị/ẩn nút Clear
        binding.etSearch.addTextChangedListener { text ->
            val hasText = text?.toString()?.isNotEmpty() == true
            binding.btnClearSearch.visibility = if (hasText) View.VISIBLE else View.GONE
            
            // Nếu xóa hết text, tự động load lại danh sách ban đầu
            if (!hasText) {
                // Sử dụng debounce ngắn để tránh load nhiều lần khi xóa từng ký tự
                searchJob?.cancel()
                searchJob = viewLifecycleOwner.lifecycleScope.launch {
                    try {
                        delay(300) // Debounce ngắn khi xóa text
                        if (isAdded && _binding != null && isActive) {
                            // Kiểm tra lại xem text có thực sự rỗng không
                            if (_binding?.etSearch?.text?.toString()?.trim()?.isEmpty() == true) {
                                performSearch("")
                            }
                        }
                    } catch (e: kotlinx.coroutines.CancellationException) {
                        throw e
                    }
                }
            }
        }
        
        // Xử lý khi nhấn Enter trên keyboard
        binding.etSearch.setOnEditorActionListener { _, actionId, _ ->
            if (actionId == EditorInfo.IME_ACTION_SEARCH) {
                binding.etSearch.clearFocus()
                hideKeyboard()
                performSearch(binding.etSearch.text.toString().trim())
                true
            } else {
                false
            }
        }
        
        // Nút tìm kiếm
        binding.btnSearch.setOnClickListener {
            binding.etSearch.clearFocus()
            hideKeyboard()
            performSearch(binding.etSearch.text.toString().trim())
        }
        
        // Nút xóa tìm kiếm
        binding.btnClearSearch.setOnClickListener {
            binding.etSearch.setText("")
            binding.etSearch.clearFocus()
            hideKeyboard()
            performSearch("") // Load lại danh sách ban đầu
        }
    }
    
    /**
     * Thực hiện tìm kiếm với query được cung cấp
     * Nếu query rỗng, sẽ load lại danh sách ban đầu
     */
    private fun performSearch(query: String) {
        // Cancel job tìm kiếm cũ nếu có
        searchJob?.cancel()
        searchJob = null
        
        // Chỉ tìm kiếm nếu fragment còn tồn tại
        if (!isAdded || _binding == null) return
        
        searchJob = viewLifecycleOwner.lifecycleScope.launch {
            try {
                // Kiểm tra lại xem fragment còn tồn tại không
                if (!isAdded || _binding == null) return@launch
                
                // Kiểm tra xem job có bị cancel không
                if (!isActive) return@launch
                
                // Reset pagination khi search
                currentPage = 1
                totalPages = 1
                currentSearchQuery = if (query.isEmpty()) null else query
                
                // Gọi API tìm kiếm (query có thể rỗng để load lại danh sách ban đầu)
                loadAssets(search = currentSearchQuery, resetPage = true)
            } catch (e: kotlinx.coroutines.CancellationException) {
                // Job bị cancel là bình thường, không cần log
                throw e
            } catch (e: Exception) {
                // Log lỗi nếu có
                android.util.Log.e("AssetList", "Error performing search", e)
            } finally {
                searchJob = null
            }
        }
    }
    
    private fun hideKeyboard() {
        val imm = context?.getSystemService(Context.INPUT_METHOD_SERVICE) as? InputMethodManager
        val view = activity?.currentFocus ?: activity?.window?.decorView?.rootView
        view?.let {
            imm?.hideSoftInputFromWindow(it.windowToken, 0)
        }
    }
    
    private fun loadAssets(search: String? = null, resetPage: Boolean = false) {
        // Guard when view is destroyed
        val startBinding = _binding ?: return
        
        // Cancel previous load job
        currentLoadJob?.cancel()
        
        // Update search query if provided
        if (search != null) {
            currentSearchQuery = search
        }
        
        // Reset pagination if needed
        if (resetPage) {
            currentPage = 1
            totalPages = 1
        }
        
        // Prevent multiple simultaneous loads
        if (isLoadingPage) {
            android.util.Log.d("AssetList", "Already loading, skipping...")
            return
        }
        isLoadingPage = true
        
        android.util.Log.d("AssetList", "Loading page $currentPage, search: $currentSearchQuery")
        
        startBinding.progressBar.visibility = View.VISIBLE
        startBinding.swipeRefresh.isRefreshing = true
        
        currentLoadJob = viewLifecycleOwner.lifecycleScope.launch {
            try {
                val b = _binding ?: return@launch
                val response = RetrofitClient.apiService.getAssets(
                    page = currentPage,
                    limit = 20, // Số items mỗi trang
                    search = currentSearchQuery
                )
                
                if (!isAdded) return@launch

                if (response.isSuccessful && response.body() != null) {
                    val responseBody = response.body()!!
                    
                    // Update pagination info - đảm bảo lấy đúng từ response
                    val newTotalPages = responseBody.pagination.totalPages
                    val newCurrentPage = responseBody.pagination.page
                    
                    android.util.Log.d("AssetList", "Response pagination: page=$newCurrentPage, totalPages=$newTotalPages, total=${responseBody.pagination.total}")
                    
                    // Cập nhật biến pagination
                    totalPages = newTotalPages
                    currentPage = newCurrentPage
                    
                    android.util.Log.d("AssetList", "Updated: currentPage=$currentPage, totalPages=$totalPages, assets: ${responseBody.assets.size}")
                    
                    // Update assets list
                    assets.clear()
                    assets.addAll(responseBody.assets)
                    assetAdapter.notifyDataSetChanged()
                    
                    // Update pagination UI - phải gọi trên main thread
                    withContext(Dispatchers.Main) {
                        updatePaginationUI()
                    }
                    
                    // Update empty state
                    if (assets.isEmpty()) {
                        b.tvEmpty.visibility = View.VISIBLE
                        b.recyclerViewAssets.visibility = View.GONE
                    } else {
                        b.tvEmpty.visibility = View.GONE
                        b.recyclerViewAssets.visibility = View.VISIBLE
                    }
                } else {
                    if (isAdded && context != null) {
                        val errorMessage = RetrofitClient.getErrorMessage(HttpException(response))
                        Toast.makeText(context, errorMessage, Toast.LENGTH_SHORT).show()
                    }
                }
            } catch (e: Exception) {
                if (isAdded && context != null) {
                    val errorMessage = RetrofitClient.getErrorMessage(e)
                    Toast.makeText(context, errorMessage, Toast.LENGTH_SHORT).show()
                }
            } finally {
                _binding?.let { b ->
                    withContext(Dispatchers.Main) {
                        b.progressBar.visibility = View.GONE
                        b.swipeRefresh.isRefreshing = false
                        // Đảm bảo UI được cập nhật ngay cả khi có lỗi
                        updatePaginationUI()
                    }
                }
                isLoadingPage = false
                currentLoadJob = null
            }
        }
    }
    
    private fun updatePaginationUI() {
        val b = _binding ?: return
        b.paginationLayout.visibility = View.VISIBLE
        b.tvPageInfo.text = "${currentPage}/${totalPages}"
        b.btnPrev.isEnabled = currentPage > 1
        b.btnNext.isEnabled = currentPage < totalPages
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
            loadAssets(search = currentSearchQuery, resetPage = true)
        }
        dialog.show(parentFragmentManager, "AddAssetDialog")
    }
    
    private fun showEditAssetDialog(asset: Asset) {
        val dialog = AssetFormDialogFragment(asset) {
            loadAssets(search = currentSearchQuery, resetPage = false)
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
                            loadAssets(search = currentSearchQuery, resetPage = false)
                        } else {
                            val errorMessage = RetrofitClient.getErrorMessage(HttpException(response))
                            Toast.makeText(requireContext(), errorMessage, Toast.LENGTH_SHORT).show()
                        }
                    } catch (e: Exception) {
                        val errorMessage = RetrofitClient.getErrorMessage(e)
                        Toast.makeText(requireContext(), errorMessage, Toast.LENGTH_SHORT).show()
                    }
                }
            }
            .setNegativeButton("Hủy", null)
            .show()
    }
    
    override fun onDestroyView() {
        super.onDestroyView()
        // Cancel all jobs khi fragment bị destroy
        searchJob?.cancel()
        searchJob = null
        currentLoadJob?.cancel()
        currentLoadJob = null
        _binding = null
    }
}

