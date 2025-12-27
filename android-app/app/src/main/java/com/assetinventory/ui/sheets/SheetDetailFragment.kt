package com.assetinventory.ui.sheets

import android.os.Bundle
import android.view.LayoutInflater
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.widget.Toast
import android.view.inputmethod.InputMethodManager
import android.content.Context
import android.widget.EditText
import android.view.inputmethod.EditorInfo
import android.text.method.ScrollingMovementMethod
import androidx.core.widget.addTextChangedListener
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import androidx.fragment.app.Fragment
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.LinearLayoutManager
import com.assetinventory.R
import com.assetinventory.data.api.RetrofitClient
import retrofit2.HttpException
import com.assetinventory.data.models.InventorySheet
import com.assetinventory.data.models.ExtraScanned
import com.assetinventory.data.models.SheetAsset
import com.assetinventory.data.models.SheetSummary
import com.assetinventory.databinding.FragmentSheetDetailBinding
import com.assetinventory.ui.scanner.UhfScannerManager
import com.assetinventory.utils.PreferencesHelper
import com.google.gson.Gson
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.coroutines.Dispatchers
import java.text.SimpleDateFormat
import java.util.*

class SheetDetailFragment : Fragment() {
    private var _binding: FragmentSheetDetailBinding? = null
    private val binding get() = _binding!!
    
    private lateinit var assetAdapter: SheetAssetAdapter
    private lateinit var extraAdapter: ExtraScannedAdapter
    private val assets = mutableListOf<SheetAsset>()
    private val extraItems = mutableListOf<ExtraScanned>()
    private var sheetId: String? = null
    private var sheet: InventorySheet? = null
    private var summary: SheetSummary? = null
    private var statusFilter: String = "all" // "all" | "checked" | "unchecked"

    // EPC scanning state
    private val scannedEpcs = linkedSetOf<String>()
    private var isScanning = false
    private var scanningJob: kotlinx.coroutines.Job? = null
    private var triggerReady = false // Chỉ quét khi bóp cò
    private var isSendingEpc = false // Đang gửi EPC batch
    
    // Cache và job management để tối ưu performance
    private var currentLoadJob: kotlinx.coroutines.Job? = null
    private val dataCache = mutableMapOf<String, List<Any>>() // Cache dữ liệu theo filter
    
    // Pagination state (manual prev/next)
    private var currentPage = 1
    private var totalPages = 1
    private var isLoadingPage = false
    private val pageSize = 10
    private var searchJob: Job? = null
    
    companion object {
        fun newInstance(sheetId: String): SheetDetailFragment {
            return SheetDetailFragment().apply {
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
        _binding = FragmentSheetDetailBinding.inflate(inflater, container, false)
        return binding.root
    }
    
    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)
        
        sheetId = arguments?.getString("sheetId")
        
        if (sheetId == null) {
            Toast.makeText(requireContext(), "Lỗi: Không có ID phiếu", Toast.LENGTH_SHORT).show()
            activity?.onBackPressed()
            return
        }
        
        setupToolbar()
        setupRecyclerView()
        setupListeners()
        setupKeyboardDismiss()
        loadSheet()
        loadSummary()
        // Load lần đầu không dùng cache
        viewLifecycleOwner.lifecycleScope.launch {
            loadAssets(resetPage = true)
        }
        
        // Set mặc định filter là "all" và highlight card "Tất cả"
        statusFilter = "all"
        updateCardSelection()
    }
    
    private fun setupToolbar() {
        (activity as? androidx.appcompat.app.AppCompatActivity)?.supportActionBar?.apply {
            setDisplayHomeAsUpEnabled(true)
            title = "SHINGTAK"
            setHomeAsUpIndicator(androidx.appcompat.R.drawable.abc_ic_ab_back_material)
        }
    }
    
    private fun setupKeyboardDismiss() {
        // Ẩn keyboard khi click vào SwipeRefreshLayout hoặc các view khác
        binding.swipeRefresh.setOnTouchListener { _, event ->
            if (event.action == android.view.MotionEvent.ACTION_DOWN) {
                val currentFocus = activity?.currentFocus
                if (currentFocus is EditText || currentFocus is com.google.android.material.textfield.TextInputEditText) {
                    // Kiểm tra xem touch có nằm trong EditText không
                    val etSearchView = binding.etSearch
                    val location = IntArray(2)
                    etSearchView.getLocationOnScreen(location)
                    val x = event.rawX.toInt()
                    val y = event.rawY.toInt()
                    
                    val isInsideEditText = x >= location[0] && x <= location[0] + etSearchView.width &&
                            y >= location[1] && y <= location[1] + etSearchView.height
                    
                    if (!isInsideEditText) {
                        // Clear focus và ẩn keyboard
                        binding.etSearch.clearFocus()
                        hideKeyboard()
                    }
                }
            }
            false // Không consume event để SwipeRefreshLayout vẫn hoạt động
        }
        
        // Ẩn keyboard khi EditText mất focus
        // Lưu listener để có thể remove sau
        binding.etSearch.setOnFocusChangeListener { view, hasFocus ->
            if (!hasFocus) {
                hideKeyboard(view)
            }
        }
        
        // Ẩn keyboard khi click vào RecyclerView
        binding.recyclerViewAssets.setOnTouchListener { _, _ ->
            binding.etSearch.clearFocus()
            hideKeyboard()
            false
        }
    }
    
    private fun setupRecyclerView() {
        assetAdapter = SheetAssetAdapter { asset ->
            toggleCheck(asset)
        }

        extraAdapter = ExtraScannedAdapter(extraItems) { item ->
            showDeleteExtraConfirmDialog(item)
        }
        
        val layoutManager = LinearLayoutManager(requireContext())
        binding.recyclerViewAssets.apply {
            this.layoutManager = layoutManager
            adapter = assetAdapter
        }
    }
    
    private fun setupListeners() {
        binding.swipeRefresh.setOnRefreshListener {
            // Clear cache khi refresh
            dataCache.clear()
            currentLoadJob?.cancel()
            
            // Reset pagination khi refresh
            currentPage = 1
            totalPages = 1
            isLoadingPage = false
            
            if (statusFilter == "extra") {
                viewLifecycleOwner.lifecycleScope.launch {
                    loadExtraInline()
                }
            } else {
                viewLifecycleOwner.lifecycleScope.launch {
                    loadAssets(resetPage = true)
                }
            }
            loadSummary()
        }
        
        // Lắng nghe thay đổi text để hiển thị/ẩn nút Clear
        binding.etSearch.addTextChangedListener { text ->
            val hasText = text?.toString()?.isNotEmpty() == true
            binding.btnClearSearch.visibility = if (hasText) View.VISIBLE else View.GONE
            
            // Nếu xóa hết text, tự động load lại danh sách ban đầu
            // Chỉ load khi người dùng xóa hết text (không phải khi đang gõ)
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

        // Manual pagination controls
        binding.btnPrev.setOnClickListener {
            binding.etSearch.clearFocus()
            hideKeyboard()
            if (currentPage <= 1) return@setOnClickListener
            currentPage -= 1
            binding.progressBar.visibility = View.VISIBLE
            viewLifecycleOwner.lifecycleScope.launch {
                if (statusFilter == "extra") {
                    loadExtraInline()
                } else {
                    loadAssets(resetPage = false)
                }
            }
        }
        binding.btnNext.setOnClickListener {
            binding.etSearch.clearFocus()
            hideKeyboard()
            if (currentPage >= totalPages) return@setOnClickListener
            currentPage += 1
            binding.progressBar.visibility = View.VISIBLE
            viewLifecycleOwner.lifecycleScope.launch {
                if (statusFilter == "extra") {
                    loadExtraInline()
                } else {
                    loadAssets(resetPage = false)
                }
            }
        }
        
        // Click listeners cho các summary cards
        binding.cardTotal.setOnClickListener {
            binding.etSearch.clearFocus()
            hideKeyboard()
            applyFilter("all")
        }
        
        binding.cardChecked.setOnClickListener {
            binding.etSearch.clearFocus()
            hideKeyboard()
            applyFilter("checked")
        }
        
        binding.cardUnchecked.setOnClickListener {
            binding.etSearch.clearFocus()
            hideKeyboard()
            applyFilter("unchecked")
        }
        
        // Click vào card "Quét thừa" để filter
        binding.cardExtraScanned.setOnClickListener {
            binding.etSearch.clearFocus()
            hideKeyboard()
            applyFilter("extra")
        }

        // EPC scanning
        binding.btnStartScan.setOnClickListener {
            binding.etSearch.clearFocus()
            hideKeyboard()
            startScanning()
        }
        binding.btnStopScan.setOnClickListener {
            binding.etSearch.clearFocus()
            hideKeyboard()
            stopScanning()
        }
        binding.btnSendEpcBatch.setOnClickListener {
            binding.etSearch.clearFocus()
            hideKeyboard()
            sendEpcBatch()
        }
        binding.btnClearEpcList.setOnClickListener {
            binding.etSearch.clearFocus()
            hideKeyboard()
            clearEpcList()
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
                // Clear cache và reset pagination
                dataCache.clear()
                currentLoadJob?.cancel()
                currentPage = 1
                totalPages = 1
                isLoadingPage = false
                
                // Kiểm tra lại xem fragment còn tồn tại không
                if (!isAdded || _binding == null) return@launch
                
                // Kiểm tra xem job có bị cancel không
                if (!isActive) return@launch
                
                // Hiển thị progress bar
                _binding?.progressBar?.visibility = View.VISIBLE
                
                // Gọi API tìm kiếm (query có thể rỗng để load lại danh sách ban đầu)
                if (statusFilter == "extra") {
                    loadExtraInline()
                } else {
                    loadAssets(resetPage = true)
                }
            } catch (e: kotlinx.coroutines.CancellationException) {
                // Job bị cancel là bình thường, không cần log
                throw e
            } catch (e: Exception) {
                // Log lỗi nếu có
                android.util.Log.e("SheetDetail", "Error performing search", e)
            } finally {
                searchJob = null
            }
        }
    }
    
    private fun loadSheet() {
        lifecycleScope.launch {
            try {
                val response = RetrofitClient.apiService.getSheetById(sheetId!!)
                if (response.isSuccessful && response.body() != null) {
                    sheet = response.body()!!
                    updateSheetInfo()
                }
            } catch (e: Exception) {
                Toast.makeText(requireContext(), "Lỗi tải thông tin phiếu: ${e.message}", Toast.LENGTH_SHORT).show()
            }
        }
    }
    
    private fun loadSummary() {
        lifecycleScope.launch {
            try {
                val response = RetrofitClient.apiService.getSheetSummary(sheetId!!)
                if (response.isSuccessful && response.body() != null) {
                    summary = response.body()!!
                    updateSummary()
                }
            } catch (e: Exception) {
                // Ignore
            }
        }
    }
    
    private suspend fun loadAssets(resetPage: Boolean = true) {
        // Khi không ở chế độ quét thừa, hiển thị adapter tài sản
        val b = _binding ?: return
        b.recyclerViewAssets.adapter = assetAdapter
        b.paginationBar.visibility = View.VISIBLE
        
        if (resetPage) {
            b.swipeRefresh.isRefreshing = true
            currentPage = 1
            totalPages = 1
            assets.clear()
        }

        try {
            if (isLoadingPage) return
            isLoadingPage = true
            val search = b.etSearch.text.toString().trim().takeIf { it.isNotEmpty() }
            val status = statusFilter.takeIf { it != "all" }
            val cacheKey = "${statusFilter}_${search ?: ""}_page${currentPage}"

            // Cache theo trang
            @Suppress("UNCHECKED_CAST")
            val cachedData = dataCache[cacheKey] as? List<SheetAsset>
            if (cachedData != null) {
                assets.clear()
                assets.addAll(cachedData)
                withContext(Dispatchers.Main) {
                    assetAdapter.updateList(assets.toList()) // Sử dụng DiffUtil
                    updateEmptyView(assets.isEmpty())
                    updatePaginationUi()
                }
                return
            }

            val response = withContext(Dispatchers.IO) {
                RetrofitClient.apiService.getSheetAssets(
                    sheetId = sheetId!!,
                    search = search,
                    status = status,
                    page = currentPage,
                    limit = pageSize
                )
            }

            if (!isAdded) return

            if (response.isSuccessful && response.body() != null) {
                val responseBody = response.body()!!
                val newData = responseBody.data
                val pagination = responseBody.pagination
                
                assets.clear()
                assets.addAll(newData)
                
                // Cập nhật pagination state
                totalPages = pagination.totalPages.coerceAtLeast(1)
                
                // Cache trang hiện tại
                dataCache[cacheKey] = newData
                
                // Update UI trên main thread với DiffUtil
                withContext(Dispatchers.Main) {
                    assets.clear()
                    assets.addAll(newData)
                    assetAdapter.updateList(assets.toList()) // Sử dụng DiffUtil thay vì notifyDataSetChanged
                    updateEmptyView(assets.isEmpty())
                    updatePaginationUi()
                }
            } else {
                withContext(Dispatchers.Main) {
                    context?.let {
                        val errorMsg = RetrofitClient.getErrorMessage(
                            HttpException(response)
                        )
                        Toast.makeText(it, errorMsg, Toast.LENGTH_SHORT).show()
                    }
                }
            }
        } catch (e: kotlinx.coroutines.CancellationException) {
            throw e // Re-throw cancellation để coroutine có thể cancel đúng cách
        } catch (e: Exception) {
            if (isAdded) {
                withContext(Dispatchers.Main) {
                    context?.let {
                        val errorMsg = RetrofitClient.getErrorMessage(e)
                        Toast.makeText(it, errorMsg, Toast.LENGTH_SHORT).show()
                    }
                }
            }
        } finally {
            withContext(Dispatchers.Main) {
                _binding?.let { binding ->
                    binding.progressBar.visibility = View.GONE
                    binding.swipeRefresh.isRefreshing = false
                    isLoadingPage = false
                }
            }
        }
    }

    private fun updatePaginationUi() {
        val b = _binding ?: return
        b.paginationBar.visibility = View.VISIBLE
        b.tvPageInfo.text = "${currentPage}/${totalPages}"
        b.btnPrev.isEnabled = currentPage > 1
        b.btnNext.isEnabled = currentPage < totalPages
    }
    
    private fun updateEmptyView(isEmpty: Boolean) {
        val b = _binding ?: return
        if (isEmpty) {
            b.cardEmpty?.visibility = View.VISIBLE
            b.recyclerViewAssets.visibility = View.GONE
        } else {
            b.cardEmpty?.visibility = View.GONE
            b.recyclerViewAssets.visibility = View.VISIBLE
        }
    }

    private suspend fun loadExtraInline() {
        val b = _binding ?: return
        // Chuyển sang adapter quét thừa
        b.recyclerViewAssets.adapter = extraAdapter
        b.paginationBar.visibility = View.VISIBLE
        b.swipeRefresh.isRefreshing = true

        try {
            val search = b.etSearch.text.toString().trim().takeIf { it.isNotEmpty() }
            val cacheKey = "extra_${search ?: ""}_page${currentPage}"

            // Kiểm tra cache
            @Suppress("UNCHECKED_CAST")
            val cachedData = dataCache[cacheKey] as? List<ExtraScanned>
            if (cachedData != null) {
                extraItems.clear()
                extraItems.addAll(cachedData)
                extraAdapter.notifyDataSetChanged()
                updateEmptyViewExtra(extraItems.isEmpty())
                updatePaginationUi()
                return
            }

            val currentSheetId = sheetId ?: return
            val response = withContext(Dispatchers.IO) {
                RetrofitClient.apiService.getExtraScanned(
                    sheetId = currentSheetId,
                    search = search,
                    page = currentPage,
                    limit = pageSize
                )
            }

            if (!isAdded) return

            if (response.isSuccessful && response.body() != null) {
                val body = response.body()!!
                val list = body.data
                val pagination = body.pagination
                extraItems.clear()
                extraItems.addAll(list)
                
                // Lưu vào cache
                dataCache[cacheKey] = list
                totalPages = pagination.totalPages.coerceAtLeast(1)
                
                // Update UI trên main thread
                withContext(Dispatchers.Main) {
                    extraAdapter.notifyDataSetChanged()
                    updateEmptyViewExtra(extraItems.isEmpty())
                    updatePaginationUi()
                }
            } else {
                withContext(Dispatchers.Main) {
                    context?.let {
                        val errorMsg = RetrofitClient.getErrorMessage(
                            HttpException(response)
                        )
                        Toast.makeText(it, errorMsg, Toast.LENGTH_SHORT).show()
                    }
                }
            }
        } catch (e: kotlinx.coroutines.CancellationException) {
            throw e // Re-throw cancellation để coroutine có thể cancel đúng cách
        } catch (e: Exception) {
            if (isAdded) {
                withContext(Dispatchers.Main) {
                    context?.let {
                        val errorMsg = RetrofitClient.getErrorMessage(e)
                        Toast.makeText(it, errorMsg, Toast.LENGTH_SHORT).show()
                    }
                }
            }
        } finally {
            withContext(Dispatchers.Main) {
                _binding?.let { binding ->
                    binding.progressBar.visibility = View.GONE
                    binding.swipeRefresh.isRefreshing = false
                }
            }
        }
    }
    
    private fun updateEmptyViewExtra(isEmpty: Boolean) {
        val b = _binding ?: return
        if (isEmpty) {
            b.cardEmpty?.visibility = View.VISIBLE
            b.recyclerViewAssets.visibility = View.GONE
        } else {
            b.cardEmpty?.visibility = View.GONE
            b.recyclerViewAssets.visibility = View.VISIBLE
        }
    }
    
    private fun toggleCheck(asset: SheetAsset) {
        val newChecked = !asset.checked
        val user = PreferencesHelper.getUser()
        
        lifecycleScope.launch {
            try {
                val response = RetrofitClient.apiService.updateCheck(
                    com.assetinventory.data.api.UpdateCheckRequest(
                        sheetId = sheetId!!,
                        assetId = asset._id,
                        checked = newChecked,
                        checkedBy = user?.username
                    )
                )
                
                if (response.isSuccessful) {
                    // Update local state
                    val index = assets.indexOfFirst { it._id == asset._id }
                    if (index >= 0) {
                        assets[index] = assets[index].copy(
                            checked = newChecked,
                            checkedBy = if (newChecked) user?.username else null,
                            checkedAt = if (newChecked) SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US).format(Date()) else null
                        )
                        // Sử dụng DiffUtil để update hiệu quả hơn
                        assetAdapter.updateList(assets.toList())
                    }
                    
                    loadSummary()
                    
                    // Invalidate cache khi toggle check
                    dataCache.clear()
                    
                    if (statusFilter != "all") {
                        // Reload if filtered
                        binding.progressBar.visibility = View.VISIBLE
                        currentPage = 1
                        totalPages = 1
                        isLoadingPage = false
                        viewLifecycleOwner.lifecycleScope.launch {
                            loadAssets(resetPage = true)
                        }
                    }
                } else {
                    val errorBody = response.errorBody()?.string()
                    val errorMessage = try {
                        val errorJson = Gson().fromJson(errorBody, Map::class.java)
                        errorJson["message"]?.toString() ?: "Lỗi cập nhật"
                    } catch (e: Exception) {
                        errorBody ?: "Lỗi cập nhật"
                    }
                    Toast.makeText(requireContext(), errorMessage, Toast.LENGTH_SHORT).show()
                }
            } catch (e: Exception) {
                Toast.makeText(requireContext(), "Lỗi: ${e.message}", Toast.LENGTH_SHORT).show()
            }
        }
    }
    
    private fun updateSheetInfo() {
        sheet?.let {
            binding.tvSheetCode.text = it.sheetCode
            binding.tvSheetName.text = it.name
            binding.tvFactory.text = it.factoryShortName
            binding.tvStatus.text = when (it.status) {
                "locked" -> "Đã khóa"
                "in_progress" -> "Đang kiểm kê"
                else -> it.status
            }

            // Hiển thị phạm vi (khu vực / bộ phận) với phông chữ nhỏ, gọn
            val areasText = it.areas?.joinToString(", ")?.takeIf { s -> s.isNotBlank() }
            val departmentsText = it.departments?.joinToString(", ")?.takeIf { s -> s.isNotBlank() }

            val parts = mutableListOf<String>()
            if (areasText != null) {
                parts.add("Khu vực: $areasText")
            }
            if (departmentsText != null) {
                parts.add("Bộ phận: $departmentsText")
            }

            if (parts.isNotEmpty()) {
                binding.tvScope.visibility = View.VISIBLE
                binding.tvScope.text = "Phạm vi: " + parts.joinToString(" | ")
            } else {
                binding.tvScope.visibility = View.GONE
            }
        }
    }
    
    private fun updateSummary() {
        summary?.let {
            binding.tvTotalAssets.text = "${it.totalAssets}"
            binding.tvChecked.text = "${it.totalChecked}"
            binding.tvUnchecked.text = "${it.totalUnchecked}"
            val extra = it.totalExtraScanned ?: 0
            binding.tvExtraScanned.text = "$extra"
        }
        // Update visual feedback cho card được chọn
        updateCardSelection()
    }
    
    private fun applyFilter(filter: String) {
        // Nếu filter không đổi thì không làm gì
        if (statusFilter == filter) return
        
        // Hủy job cũ nếu đang chạy
        currentLoadJob?.cancel()
        
        statusFilter = filter
        
        // Reset pagination khi đổi filter
        currentPage = 1
        totalPages = 1
        isLoadingPage = false
        
        // Update visual feedback
        updateCardSelection()
        
        // Phản hồi UI ngay lập tức - hiện progress bar
        binding.progressBar.visibility = View.VISIBLE
        
        if (statusFilter == "extra") {
            binding.paginationBar.visibility = View.VISIBLE
            // Kiểm tra cache trước
            val cacheKey = "extra_${binding.etSearch.text.toString().trim()}_page${currentPage}"
            @Suppress("UNCHECKED_CAST")
            val cachedData = dataCache[cacheKey] as? List<ExtraScanned>
            if (cachedData != null && cachedData.isNotEmpty()) {
                // Có cache, hiển thị ngay
                extraItems.clear()
                extraItems.addAll(cachedData)
                binding.recyclerViewAssets.adapter = extraAdapter
                extraAdapter.notifyDataSetChanged()
                updatePaginationUi()
                binding.progressBar.visibility = View.GONE
            } else {
                currentLoadJob = viewLifecycleOwner.lifecycleScope.launch {
                    loadExtraInline()
                }
            }
        } else {
            binding.paginationBar.visibility = View.VISIBLE
            // Kiểm tra cache trước (chỉ page 1)
            val cacheKey = "${statusFilter}_${binding.etSearch.text.toString().trim()}_page1"
            @Suppress("UNCHECKED_CAST")
            val cachedData = dataCache[cacheKey] as? List<SheetAsset>
            if (cachedData != null && cachedData.isNotEmpty()) {
                // Có cache, hiển thị ngay
                assets.clear()
                assets.addAll(cachedData)
                binding.recyclerViewAssets.adapter = assetAdapter
                assetAdapter.updateList(assets.toList()) // Sử dụng DiffUtil
                updatePaginationUi()
                binding.progressBar.visibility = View.GONE
            } else {
                currentLoadJob = viewLifecycleOwner.lifecycleScope.launch {
                    loadAssets(resetPage = true)
                }
            }
        }
    }
    
    private fun updateCardSelection() {
        // Reset tất cả cards về trạng thái mặc định
        binding.cardTotal.cardElevation = 2f
        binding.cardTotal.setCardBackgroundColor(0xFFF3F4F6.toInt())
        
        binding.cardChecked.cardElevation = 2f
        binding.cardChecked.setCardBackgroundColor(0xFFECFDF5.toInt())
        
        binding.cardUnchecked.cardElevation = 2f
        binding.cardUnchecked.setCardBackgroundColor(0xFFFEF2F2.toInt())
        
        binding.cardExtraScanned.cardElevation = 2f
        binding.cardExtraScanned.setCardBackgroundColor(0xFFFEF3C7.toInt())
        
        // Highlight card được chọn
        when (statusFilter) {
            "all" -> {
                binding.cardTotal.cardElevation = 6f
                binding.cardTotal.setCardBackgroundColor(0xFFE5E7EB.toInt())
            }
            "checked" -> {
                binding.cardChecked.cardElevation = 6f
                binding.cardChecked.setCardBackgroundColor(0xFFD1FAE5.toInt())
            }
            "unchecked" -> {
                binding.cardUnchecked.cardElevation = 6f
                binding.cardUnchecked.setCardBackgroundColor(0xFFFEE2E2.toInt())
            }
            "extra" -> {
                binding.cardExtraScanned.cardElevation = 6f
                binding.cardExtraScanned.setCardBackgroundColor(0xFFFDE68A.toInt())
            }
        }
    }

    // =================== EPC SCANNING ===================

    private fun startScanning() {
        if (isScanning) {
            Toast.makeText(requireContext(), "Đang quét rồi", Toast.LENGTH_SHORT).show()
            return
        }
        if (sheetId == null) {
            Toast.makeText(requireContext(), "Chưa có ID phiếu", Toast.LENGTH_SHORT).show()
            return
        }

        // Hiển thị EPC scanning section nếu đang ẩn
        binding.cardEpcScanning?.visibility = View.VISIBLE
        binding.btnStartScan.isEnabled = false
        binding.btnStopScan.isEnabled = true

        viewLifecycleOwner.lifecycleScope.launch {
            try {
                val manager = UhfScannerManager.get()
                val opened = manager.open()
                if (!opened) {
                    Toast.makeText(requireContext(), "Không mở được scanner", Toast.LENGTH_SHORT).show()
                    // Khôi phục UI nếu không mở được scanner
                    binding.btnStartScan.isEnabled = true
                    binding.btnStopScan.isEnabled = false
                    return@launch
                }

                triggerReady = true
                isScanning = true
                Toast.makeText(requireContext(), "Bóp cò để quét EPC, thả cò để dừng", Toast.LENGTH_SHORT).show()

                // Polling EPC khi trigger đang giữ (inventory đang chạy)
                scanningJob = viewLifecycleOwner.lifecycleScope.launch {
                    while (isActive && isScanning) {
                        try {
                            val tags = manager.getEpcList()
                            var added = false
                            for (tag in tags) {
                                val epc = tag.epc
                                if (!epc.isNullOrEmpty()) {
                                    val wasNew = scannedEpcs.add(epc)
                                    if (wasNew) {
                                        added = true
                                        android.util.Log.d("SheetDetail", "New EPC scanned: $epc (RSSI: ${tag.rssi})")
                                    }
                                }
                            }
                            if (added) {
                                android.util.Log.d("SheetDetail", "Total EPCs scanned: ${scannedEpcs.size}")
                                updateEpcUi()
                            }
                        } catch (e: Exception) {
                            android.util.Log.e("SheetDetail", "Error reading EPC", e)
                        }
                        kotlinx.coroutines.delay(200)
                    }
                }
            } catch (e: Exception) {
                android.util.Log.e("SheetDetail", "Error preparing scan", e)
                Toast.makeText(requireContext(), "Lỗi quét EPC: ${e.message}", Toast.LENGTH_SHORT).show()
                isScanning = false
                triggerReady = false
                // Khôi phục UI nếu lỗi
                binding.btnStartScan.isEnabled = true
                binding.btnStopScan.isEnabled = false
            }
        }
    }

    private fun stopScanning() {
        if (!isScanning) {
            android.util.Log.d("SheetDetail", "stopScanning: Already stopped")
            return
        }
        
        android.util.Log.d("SheetDetail", "stopScanning: Stopping...")
        isScanning = false
        scanningJob?.cancel()
        scanningJob = null
        
        // Cập nhật UI
        binding.btnStartScan.isEnabled = true
        binding.btnStopScan.isEnabled = false
        
        viewLifecycleOwner.lifecycleScope.launch {
            try {
                val manager = UhfScannerManager.get()
                manager.stopInventory()
                manager.close()
                android.util.Log.d("SheetDetail", "stopScanning: Successfully stopped")
                Toast.makeText(requireContext(), "Đã dừng quét EPC", Toast.LENGTH_SHORT).show()
            } catch (e: Exception) {
                android.util.Log.e("SheetDetail", "Error stopping scan", e)
            }
        }
    }
    
    private suspend fun stopScanningSync() {
        if (!isScanning) {
            // Đảm bảo UI đúng ngay cả khi không đang quét
            withContext(Dispatchers.Main) {
                binding.btnStartScan.isEnabled = true
                binding.btnStopScan.isEnabled = false
            }
            return
        }
        
        isScanning = false
        triggerReady = false
        scanningJob?.cancel()
        scanningJob = null
        
        try {
            val manager = UhfScannerManager.get()
            manager.stopInventory()
            manager.close()
            android.util.Log.d("SheetDetail", "stopScanningSync: Successfully stopped")
        } catch (e: Exception) {
            android.util.Log.e("SheetDetail", "Error stopping scan sync", e)
        } finally {
            // Khôi phục UI sau khi dừng quét
            withContext(Dispatchers.Main) {
                binding.btnStartScan.isEnabled = true
                binding.btnStopScan.isEnabled = false
            }
        }
    }

    // Trigger handlers (hardware key)
    fun onTriggerDown(keyCode: Int): Boolean {
        // Chỉ xử lý khi đang sẵn sàng quét
        if (!triggerReady || !isScanning) {
            return false
        }
        
        // Bỏ qua volume keys và các phím hệ thống - những phím này không phải là trigger của máy quét
        if (keyCode == android.view.KeyEvent.KEYCODE_VOLUME_UP || 
            keyCode == android.view.KeyEvent.KEYCODE_VOLUME_DOWN ||
            keyCode == android.view.KeyEvent.KEYCODE_BACK ||
            keyCode == android.view.KeyEvent.KEYCODE_HOME ||
            keyCode == android.view.KeyEvent.KEYCODE_MENU ||
            keyCode == android.view.KeyEvent.KEYCODE_POWER) {
            return false
        }
        
        // Log để debug - xem keycode nào đang được xử lý
        android.util.Log.d("SheetDetail", "TriggerDown: keyCode=$keyCode, triggerReady=$triggerReady, isScanning=$isScanning")
        
        viewLifecycleOwner.lifecycleScope.launch {
            try {
                val manager = UhfScannerManager.get()
                val started = manager.startInventory()
                if (started) {
                    android.util.Log.d("SheetDetail", "TriggerDown: startInventory OK (keyCode=$keyCode)")
                } else {
                    android.util.Log.w("SheetDetail", "TriggerDown: startInventory failed")
                }
            } catch (e: Exception) {
                android.util.Log.e("SheetDetail", "TriggerDown error", e)
            }
        }
        return true
    }

    fun onTriggerUp(keyCode: Int): Boolean {
        // Chỉ xử lý khi đang sẵn sàng quét
        if (!triggerReady || !isScanning) {
            return false
        }
        
        // Bỏ qua volume keys và các phím hệ thống
        if (keyCode == android.view.KeyEvent.KEYCODE_VOLUME_UP || 
            keyCode == android.view.KeyEvent.KEYCODE_VOLUME_DOWN ||
            keyCode == android.view.KeyEvent.KEYCODE_BACK ||
            keyCode == android.view.KeyEvent.KEYCODE_HOME ||
            keyCode == android.view.KeyEvent.KEYCODE_MENU ||
            keyCode == android.view.KeyEvent.KEYCODE_POWER) {
            return false
        }
        
        android.util.Log.d("SheetDetail", "TriggerUp: keyCode=$keyCode, triggerReady=$triggerReady, isScanning=$isScanning")
        
        viewLifecycleOwner.lifecycleScope.launch {
            try {
                val manager = UhfScannerManager.get()
                manager.stopInventory()
                android.util.Log.d("SheetDetail", "TriggerUp: stopInventory (keyCode=$keyCode)")
            } catch (e: Exception) {
                android.util.Log.e("SheetDetail", "TriggerUp error", e)
            }
        }
        return true
    }
    
    // Method để kiểm tra xem có đang sẵn sàng quét không
    fun isReadyForScanning(): Boolean {
        return triggerReady && isScanning
    }

    private fun updateEpcUi() {
        val count = scannedEpcs.size
        binding.tvEpcCount.text = "Đã quét EPC: $count"
        if (count > 0) {
            binding.tvEpcList.text = scannedEpcs.joinToString(separator = "\n")
            android.util.Log.d("SheetDetail", "updateEpcUi: Displaying $count EPCs")
        } else {
            binding.tvEpcList.text = ""
        }
    }

    private fun clearEpcList() {
        scannedEpcs.clear()
        updateEpcUi()
        
        // Đảm bảo có thể quét lại sau khi xóa danh sách
        if (!isScanning) {
            binding.btnStartScan.isEnabled = true
            binding.btnStopScan.isEnabled = false
        }
        
        Toast.makeText(requireContext(), "Đã xóa danh sách EPC tạm", Toast.LENGTH_SHORT).show()
    }

    private fun sendEpcBatch() {
        // Kiểm tra xem có đang gửi không để tránh gửi trùng
        if (isSendingEpc) {
            Toast.makeText(requireContext(), "Đang gửi kiểm kê, vui lòng đợi...", Toast.LENGTH_SHORT).show()
            return
        }
        
        val currentSheetId = sheetId ?: run {
            Toast.makeText(requireContext(), "Lỗi: Không có ID phiếu", Toast.LENGTH_SHORT).show()
            return
        }
        
        // Lưu danh sách EPC trước khi dừng quét (tránh bị clear)
        val epcList = scannedEpcs.toList()
        
        if (epcList.isEmpty()) {
            Toast.makeText(requireContext(), "Chưa có EPC nào để gửi. Vui lòng quét EPC trước.", Toast.LENGTH_LONG).show()
            android.util.Log.w("SheetDetail", "sendEpcBatch: EPC list is empty")
            return
        }
        
        android.util.Log.d("SheetDetail", "sendEpcBatch: Preparing to send ${epcList.size} EPCs")
        android.util.Log.d("SheetDetail", "sendEpcBatch: EPC list: ${epcList.joinToString(", ")}")
        
        val user = PreferencesHelper.getUser()
        if (user == null) {
            Toast.makeText(requireContext(), "Lỗi: Chưa đăng nhập", Toast.LENGTH_SHORT).show()
            android.util.Log.e("SheetDetail", "sendEpcBatch: User is null")
            return
        }

        // Đánh dấu đang gửi và disable nút
        isSendingEpc = true
        binding.btnSendEpcBatch.isEnabled = false
        binding.btnSendEpcBatch.text = "Đang gửi..."
        binding.progressBar.visibility = View.VISIBLE
        
        lifecycleScope.launch {
            try {
                // Dừng quét trước khi gửi (await để đảm bảo dừng xong)
                if (isScanning) {
                    android.util.Log.d("SheetDetail", "sendEpcBatch: Stopping scan before sending")
                    stopScanningSync()
                }
                
                android.util.Log.d("SheetDetail", "sendEpcBatch: Creating request - sheetId=$currentSheetId, epcCount=${epcList.size}, checkedBy=${user.username}")
                android.util.Log.d("SheetDetail", "sendEpcBatch: EPC list details: ${epcList.take(5).joinToString(", ")}${if (epcList.size > 5) "..." else ""}")
                
                val request = com.assetinventory.data.api.BatchEpcRequest(
                    sheetId = currentSheetId,
                    epcList = epcList,
                    checked = true,
                    checkedBy = user.username
                )
                
                // Log request để debug
                android.util.Log.d("SheetDetail", "sendEpcBatch: Request object - sheetId=${request.sheetId}, epcList.size=${request.epcList.size}, checked=${request.checked}, checkedBy=${request.checkedBy}")
                
                // Đảm bảo chỉ gọi batch API một lần, không loop
                android.util.Log.d("SheetDetail", "sendEpcBatch: Sending SINGLE batch request to API endpoint: POST /api/inventory-checks/batch-by-epc")
                android.util.Log.d("SheetDetail", "sendEpcBatch: This is a BATCH request, NOT individual requests")
                android.util.Log.d("SheetDetail", "sendEpcBatch: Request will contain ${epcList.size} EPCs in ONE request body")
                
                val response = withContext(Dispatchers.IO) {
                    RetrofitClient.apiService.batchCheckByEpc(request)
                }
                
                android.util.Log.d("SheetDetail", "sendEpcBatch: Response received - code=${response.code()}, isSuccessful=${response.isSuccessful}")
                
                if (response.isSuccessful && response.body() != null) {
                    val body = response.body()!!
                    android.util.Log.d("SheetDetail", "Batch EPC response: success=${body.success}, failed=${body.failed}, extra=${body.extraScanned}, total=${body.total}")
                    
                    // Chỉ update UI nếu fragment còn tồn tại
                    if (isAdded && _binding != null) {
                        val message = "Gửi EPC thành công!\n" +
                                "✓ Thành công: ${body.success}\n" +
                                "✗ Thất bại: ${body.failed}\n" +
                                "⚠ Quét thừa: ${body.extraScanned ?: 0}"
                        
                        Toast.makeText(requireContext(), message, Toast.LENGTH_LONG).show()
                        
                        // Invalidate cache và reload dữ liệu
                        dataCache.clear()
                        currentPage = 1
                        totalPages = 1
                        isLoadingPage = false
                        _binding?.progressBar?.visibility = View.VISIBLE
                        viewLifecycleOwner.lifecycleScope.launch {
                            if (statusFilter == "extra") {
                                loadExtraInline()
                            } else {
                                loadAssets(resetPage = true)
                            }
                        }
                        loadSummary()
                        loadExtraScanned()
                        
                        // Giữ lại danh sách EPC tạm để người dùng chủ động xóa
                        Toast.makeText(
                            requireContext(),
                            "Đã gửi kiểm kê. Danh sách EPC tạm được giữ lại, bạn có thể bấm \"Xóa danh sách\" để dọn.",
                            Toast.LENGTH_LONG
                        ).show()
                        
                        // Khôi phục UI để có thể quét lại
                        _binding?.let { b ->
                            b.btnStartScan.isEnabled = true
                            b.btnStopScan.isEnabled = false
                        }
                    }
                } else {
                    android.util.Log.e("SheetDetail", "Batch EPC failed: code=${response.code()}")
                    if (isAdded && _binding != null) {
                        val errorMessage = RetrofitClient.getErrorMessage(HttpException(response))
                        Toast.makeText(requireContext(), errorMessage, Toast.LENGTH_LONG).show()
                        
                        // Khôi phục UI ngay cả khi lỗi để có thể thử lại
                        _binding?.let { b ->
                            b.btnStartScan.isEnabled = true
                            b.btnStopScan.isEnabled = false
                        }
                    }
                }
            } catch (e: Exception) {
                android.util.Log.e("SheetDetail", "Error sending batch EPC", e)
                if (isAdded && _binding != null) {
                    val errorMessage = RetrofitClient.getErrorMessage(e)
                    Toast.makeText(requireContext(), errorMessage, Toast.LENGTH_LONG).show()
                    
                    // Khôi phục UI trong catch để có thể thử lại
                    _binding?.let { b ->
                        b.btnStartScan.isEnabled = true
                        b.btnStopScan.isEnabled = false
                    }
                }
            } finally {
                // Đánh dấu đã hoàn thành gửi
                isSendingEpc = false
                
                // Chỉ update UI nếu fragment còn tồn tại
                _binding?.let { b ->
                    b.progressBar.visibility = View.GONE
                    
                    // Khôi phục nút "Gửi kiểm kê"
                    b.btnSendEpcBatch.isEnabled = true
                    b.btnSendEpcBatch.text = "Gửi kiểm kê"
                    
                    // Đảm bảo UI luôn được khôi phục trong finally
                    if (!isScanning) {
                        b.btnStartScan.isEnabled = true
                        b.btnStopScan.isEnabled = false
                    }
                }
            }
        }
    }

    private fun navigateToExtraScanned() {
        val currentSheetId = sheetId ?: run {
            Toast.makeText(requireContext(), "Lỗi: Không có ID phiếu", Toast.LENGTH_SHORT).show()
            return
        }
        
        val fragment = ExtraScannedFragment.newInstance(currentSheetId)
        parentFragmentManager.beginTransaction()
            .replace(R.id.fragment_container, fragment)
            .addToBackStack("extra_scanned")
            .commit()
    }
    
    private fun loadExtraScanned() {
        // Load để cập nhật số lượng trong summary
        val currentSheetId = sheetId ?: return
        viewLifecycleOwner.lifecycleScope.launch {
            try {
                // Chỉ lấy 1 item để đọc pagination.total (nhanh, không tải nhiều)
                val response = RetrofitClient.apiService.getExtraScanned(
                    sheetId = currentSheetId,
                    search = null,
                    page = 1,
                    limit = 1
                )
                if (response.isSuccessful && response.body() != null) {
                    val body = response.body()!!
                    val count = body.pagination.total
                    // Cập nhật summary nếu có
                    summary?.let {
                        summary = it.copy(totalExtraScanned = count)
                        updateSummary()
                    }
                    // Nếu đang ở tab quét thừa thì cập nhật luôn danh sách
                    if (statusFilter == "extra") {
                        // Reload tab quét thừa theo page hiện tại
                        loadExtraInline()
                    }
                }
            } catch (e: Exception) {
                android.util.Log.e("SheetDetail", "Error loading extra scanned for summary: ${e.message}", e)
            }
        }
    }

    override fun onResume() {
        super.onResume()
        // Refresh summary when returning to this fragment (e.g., from ExtraScannedFragment)
        if (sheetId != null) {
            loadSummary()
            loadExtraScanned()
        }
    }

    override fun onDestroyView() {
        super.onDestroyView()
        // Dừng tất cả coroutines và cleanup resources
        stopScanning()
        currentLoadJob?.cancel()
        currentLoadJob = null
        searchJob?.cancel()
        searchJob = null
        scanningJob?.cancel()
        scanningJob = null
        _binding = null
    }
    
    override fun onPause() {
        super.onPause()
        // Dừng quét khi fragment bị pause để tiết kiệm pin
        if (isScanning) {
            stopScanning()
        }
    }

    private fun hideKeyboard(view: View) {
        val imm = context?.getSystemService(Context.INPUT_METHOD_SERVICE) as? InputMethodManager
        imm?.hideSoftInputFromWindow(view.windowToken, 0)
    }
    
    private fun hideKeyboard() {
        val imm = context?.getSystemService(Context.INPUT_METHOD_SERVICE) as? InputMethodManager
        val view = activity?.currentFocus ?: activity?.window?.decorView?.rootView
        view?.let {
            imm?.hideSoftInputFromWindow(it.windowToken, 0)
        }
    }
    
    private fun showDeleteExtraConfirmDialog(item: ExtraScanned) {
        MaterialAlertDialogBuilder(requireContext())
            .setTitle("Xác nhận xóa")
            .setMessage("Bạn có chắc muốn xóa tài sản quét thừa này?\n${item.assetCode} - ${item.assetName}")
            .setPositiveButton("Xóa") { _, _ ->
                deleteExtraScanned(item)
            }
            .setNegativeButton("Hủy", null)
            .show()
    }
    
    private fun deleteExtraScanned(item: ExtraScanned) {
        val currentSheetId = sheetId ?: run {
            Toast.makeText(requireContext(), "Lỗi: Không có ID phiếu", Toast.LENGTH_SHORT).show()
            return
        }
        
        binding.progressBar.visibility = View.VISIBLE
        
        viewLifecycleOwner.lifecycleScope.launch {
            try {
                val response = withContext(Dispatchers.IO) {
                    RetrofitClient.apiService.deleteExtraScanned(
                        sheetId = currentSheetId,
                        assetId = item.id
                    )
                }
                
                if (response.isSuccessful) {
                    // Xóa khỏi danh sách
                    val index = extraItems.indexOfFirst { it.id == item.id }
                    if (index >= 0) {
                        extraItems.removeAt(index)
                        extraAdapter.removeItem(item)
                    }
                    
                    // Xóa cache
                    val search = binding.etSearch.text.toString().trim()
                    val cacheKey = "extra_${search ?: ""}_page${currentPage}"
                    dataCache.remove(cacheKey)
                    
                    // Reload để cập nhật pagination
                    loadExtraInline()
                    loadSummary()
                    loadExtraScanned()
                    
                    Toast.makeText(requireContext(), "Đã xóa thành công", Toast.LENGTH_SHORT).show()
                } else {
                    val errorMsg = response.errorBody()?.string() ?: "Lỗi xóa: ${response.code()}"
                    Toast.makeText(requireContext(), errorMsg, Toast.LENGTH_SHORT).show()
                }
            } catch (e: Exception) {
                android.util.Log.e("SheetDetail", "Error deleting extra scanned", e)
                Toast.makeText(requireContext(), "Lỗi: ${e.message}", Toast.LENGTH_SHORT).show()
            } finally {
                binding.progressBar.visibility = View.GONE
            }
        }
    }
    
}

