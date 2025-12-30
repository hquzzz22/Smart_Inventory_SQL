package com.assetinventory.ui.sheets

import android.view.LayoutInflater
import android.view.ViewGroup
import androidx.recyclerview.widget.RecyclerView
import com.assetinventory.data.models.ExtraScanned
import com.assetinventory.databinding.ItemExtraScannedBinding
import java.text.SimpleDateFormat
import java.util.*

class ExtraScannedAdapter(
    private val items: MutableList<ExtraScanned>,
    private val onDeleteClick: (ExtraScanned) -> Unit
) : RecyclerView.Adapter<ExtraScannedAdapter.ExtraScannedViewHolder>() {
    
    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): ExtraScannedViewHolder {
        val binding = ItemExtraScannedBinding.inflate(
            LayoutInflater.from(parent.context),
            parent,
            false
        )
        return ExtraScannedViewHolder(binding)
    }
    
    override fun onBindViewHolder(holder: ExtraScannedViewHolder, position: Int) {
        holder.bind(items[position])
    }
    
    override fun getItemCount() = items.size
    
    fun updateList(newList: List<ExtraScanned>) {
        items.clear()
        items.addAll(newList)
        notifyDataSetChanged()
    }
    
    fun removeItem(item: ExtraScanned) {
        val position = items.indexOfFirst { it.id == item.id }
        if (position >= 0) {
            items.removeAt(position)
            notifyItemRemoved(position)
        }
    }
    
    inner class ExtraScannedViewHolder(
        private val binding: ItemExtraScannedBinding
    ) : RecyclerView.ViewHolder(binding.root) {
        
        fun bind(item: ExtraScanned) {
            binding.apply {
                tvAssetCode.text = item.assetCode
                tvAssetName.text = item.assetName
                tvArea.text = item.area ?: "N/A"
                tvDepartment.text = item.departmentName ?: (item.departmentCode ?: "N/A")
                tvEpc.text = "EPC: ${item.epc ?: "N/A"}"
                
                // Format scanned info
                val scannedBy = item.scannedBy ?: "N/A"
                val scannedAt = item.scannedAt?.let { dateStr ->
                    try {
                        val inputFormat = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US)
                        val outputFormat = SimpleDateFormat("dd/MM/yyyy HH:mm", Locale.getDefault())
                        val date = inputFormat.parse(dateStr)
                        date?.let { outputFormat.format(it) } ?: dateStr
                    } catch (e: Exception) {
                        dateStr
                    }
                } ?: "N/A"
                
                tvScannedInfo.text = "Quét bởi: $scannedBy\nLúc: $scannedAt"
                
                btnDelete.setOnClickListener {
                    onDeleteClick(item)
                }
            }
        }
    }
}

































































































