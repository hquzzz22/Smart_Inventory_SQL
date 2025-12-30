package com.assetinventory.ui.sheets

import android.view.LayoutInflater
import android.view.ViewGroup
import androidx.recyclerview.widget.RecyclerView
import com.assetinventory.data.models.InventorySheet
import com.assetinventory.databinding.ItemSheetBinding
import java.text.SimpleDateFormat
import java.util.*

class SheetAdapter(
    private val sheets: List<InventorySheet>,
    private val onItemClick: (InventorySheet) -> Unit
) : RecyclerView.Adapter<SheetAdapter.SheetViewHolder>() {
    
    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): SheetViewHolder {
        val binding = ItemSheetBinding.inflate(
            LayoutInflater.from(parent.context),
            parent,
            false
        )
        return SheetViewHolder(binding)
    }
    
    override fun onBindViewHolder(holder: SheetViewHolder, position: Int) {
        holder.bind(sheets[position])
    }
    
    override fun getItemCount() = sheets.size
    
    inner class SheetViewHolder(
        private val binding: ItemSheetBinding
    ) : RecyclerView.ViewHolder(binding.root) {
        
        fun bind(sheet: InventorySheet) {
            binding.apply {
                tvSheetCode.text = sheet.sheetCode
                tvSheetName.text = sheet.name
                tvFactory.text = sheet.factoryShortName ?: "N/A"
                
                // Format areas
                val areasText = if (sheet.areas.isNullOrEmpty()) {
                    "Không có"
                } else {
                    sheet.areas.take(2).joinToString(", ") + 
                    if (sheet.areas.size > 2) "..." else ""
                }
                tvAreas.text = areasText
                
                // Format departments
                val deptsText = if (sheet.departments.isNullOrEmpty()) {
                    "Không có"
                } else {
                    sheet.departments.take(2).joinToString(", ") + 
                    if (sheet.departments.size > 2) "..." else ""
                }
                tvDepartments.text = deptsText
                
                // Status badge
                val statusText = when (sheet.status) {
                    "locked" -> "Đã khóa"
                    "in_progress" -> "Đang kiểm kê"
                    else -> sheet.status
                }
                tvStatus.text = statusText
                
                // Format date
                sheet.createdAt?.let {
                    try {
                        val inputFormat = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US)
                        val outputFormat = SimpleDateFormat("dd/MM/yyyy HH:mm", Locale.getDefault())
                        val date = inputFormat.parse(it)
                        tvCreatedAt.text = date?.let { outputFormat.format(it) } ?: it
                    } catch (e: Exception) {
                        tvCreatedAt.text = it
                    }
                } ?: run {
                    tvCreatedAt.text = "N/A"
                }
                
                root.setOnClickListener {
                    onItemClick(sheet)
                }
            }
        }
    }
}







































































































