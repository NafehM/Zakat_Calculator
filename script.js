// Row counters used to generate unique IDs for each table row
let assetRowCount = 0;
let paymentRowCount = 0;

// Seed both tables with 3 empty rows on page load
window.onload = function () {
  for (let i = 0; i < 3; i++) {
    addAssetRow();
  }
  for (let i = 0; i < 3; i++) {
    addPaymentRow();
  }
};

// Appends a new editable asset row to the Assets table
function addAssetRow() {
  assetRowCount++;
  const tbody = document.getElementById("assetsBody");
  const row = document.createElement("tr");
  row.id = `asset-row-${assetRowCount}`;
  row.innerHTML = `
                <td><input type="text" placeholder="e.g., Gold, Cash, Stocks" id="asset-name-${assetRowCount}"></td>
                <td><input type="number" placeholder="Quantity" id="asset-amount-${assetRowCount}" oninput="calculateRow(${assetRowCount})"></td>
                <td><input type="number" placeholder="Value" id="asset-worth-${assetRowCount}" oninput="calculateRow(${assetRowCount})"></td>
                <td><input type="number" id="asset-zakat-${assetRowCount}" readonly style="background: #f0f0f0;"></td>
                <td><button class="btn btn-remove" onclick="removeRow('asset', ${assetRowCount})">Remove</button></td>
            `;
  tbody.appendChild(row);
}

// Appends a new editable payment row to the Payments table
function addPaymentRow() {
  paymentRowCount++;
  const tbody = document.getElementById("paymentsBody");
  const row = document.createElement("tr");
  row.id = `payment-row-${paymentRowCount}`;
  row.innerHTML = `
                <td><input type="date" id="payment-date-${paymentRowCount}"></td>
                <td><input type="text" placeholder="e.g., Cash, Bank Transfer" id="payment-how-${paymentRowCount}"></td>
                <td><input type="number" placeholder="Amount" id="payment-amount-${paymentRowCount}" oninput="calculateTotals()"></td>
                <td><button class="btn btn-remove" onclick="removeRow('payment', ${paymentRowCount})">Remove</button></td>
            `;
  tbody.appendChild(row);
}

// Removes a row by type ("asset" or "payment") and its numeric ID
function removeRow(type, id) {
  const row = document.getElementById(`${type}-row-${id}`);
  if (row) {
    row.remove();
    calculateTotals();
  }
}

// Recalculates the Zakat field (2.5% of worth) for a single asset row
function calculateRow(id) {
  const worth =
    parseFloat(document.getElementById(`asset-worth-${id}`).value) || 0;
  const zakat = worth * 0.025;
  document.getElementById(`asset-zakat-${id}`).value = zakat.toFixed(2);
  calculateTotals();
}

// Sums all asset and payment rows, then updates the totals and summary section
function calculateTotals() {
  let totalWorth = 0;
  let totalZakat = 0;
  let totalPaid = 0;

  // Sum asset worth and zakat columns
  const assetRows = document.querySelectorAll("#assetsBody tr");
  assetRows.forEach((row) => {
    const worthInput = row.querySelector('input[id^="asset-worth-"]');
    const zakatInput = row.querySelector('input[id^="asset-zakat-"]');
    if (worthInput && zakatInput) {
      totalWorth += parseFloat(worthInput.value) || 0;
      totalZakat += parseFloat(zakatInput.value) || 0;
    }
  });

  // Sum payment amounts
  const paymentRows = document.querySelectorAll("#paymentsBody tr");
  paymentRows.forEach((row) => {
    const amountInput = row.querySelector('input[id^="payment-amount-"]');
    if (amountInput) {
      totalPaid += parseFloat(amountInput.value) || 0;
    }
  });

  // Update table footer totals
  document.getElementById("totalWorth").textContent = totalWorth.toFixed(2);
  document.getElementById("totalZakat").textContent = totalZakat.toFixed(2);
  document.getElementById("totalPaid").textContent = totalPaid.toFixed(2);

  // Update summary box values
  document.getElementById("summaryZakat").textContent =
    "$" + totalZakat.toFixed(2);
  document.getElementById("summaryPaid").textContent =
    "$" + totalPaid.toFixed(2);

  // Show remaining balance with a label indicating due, overpaid, or settled
  const remaining = totalZakat - totalPaid;
  const remainingElement = document.getElementById("summaryRemaining");
  remainingElement.textContent = "$" + Math.abs(remaining).toFixed(2);

  if (remaining > 0) {
    remainingElement.className = "summary-value remaining-positive";
    remainingElement.textContent += " (Due)";
  } else if (remaining < 0) {
    remainingElement.className = "summary-value remaining-negative";
    remainingElement.textContent += " (Overpaid)";
  } else {
    remainingElement.className = "summary-value";
    remainingElement.textContent += " (Paid in Full)";
  }
}

// Exports both tables to a single CSV file with ASSETS and PAYMENTS sections
function exportCSV() {
  let csv = "ASSETS\n";
  csv += "Name,Amount,Worth ($),Zakat (2.5%)\n";

  document.querySelectorAll("#assetsBody tr").forEach((row) => {
    const name = row.querySelector('input[id^="asset-name-"]')?.value || "";
    const amount = row.querySelector('input[id^="asset-amount-"]')?.value || "";
    const worth = row.querySelector('input[id^="asset-worth-"]')?.value || "";
    const zakat = row.querySelector('input[id^="asset-zakat-"]')?.value || "";
    csv += `"${name}","${amount}","${worth}","${zakat}"\n`;
  });

  csv += "\nPAYMENTS\n";
  csv += "Date,Method,Amount ($)\n";

  document.querySelectorAll("#paymentsBody tr").forEach((row) => {
    const date = row.querySelector('input[id^="payment-date-"]')?.value || "";
    const method = row.querySelector('input[id^="payment-how-"]')?.value || "";
    const amount =
      row.querySelector('input[id^="payment-amount-"]')?.value || "";
    csv += `"${date}","${method}","${amount}"\n`;
  });

  // Trigger a CSV file download in the browser
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `zakat-calculation-${new Date().toISOString().split("T")[0]}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Opens the browser print dialog so the user can save the page as PDF
function exportPDF() {
  window.print();
}

// Reads a CSV file and populates both tables with the parsed data
function importCSV(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (e) {
    try {
      // Split into non-empty lines
      const lines = e.target.result
        .split("\n")
        .map((l) => l.trim())
        .filter((l) => l);

      // Clear existing rows before loading new data
      document.getElementById("assetsBody").innerHTML = "";
      document.getElementById("paymentsBody").innerHTML = "";
      assetRowCount = 0;
      paymentRowCount = 0;

      let section = null;
      let skipHeader = false;

      for (const line of lines) {
        // Section markers switch context; the next line is always a header to skip
        if (line === "ASSETS") {
          section = "assets";
          skipHeader = true;
          continue;
        }
        if (line === "PAYMENTS") {
          section = "payments";
          skipHeader = true;
          continue;
        }
        if (skipHeader) {
          skipHeader = false;
          continue;
        }

        const cols = parseCSVLine(line);

        if (section === "assets") {
          addAssetRow();
          const id = assetRowCount;
          document.getElementById(`asset-name-${id}`).value = cols[0] || "";
          document.getElementById(`asset-amount-${id}`).value = cols[1] || "";
          document.getElementById(`asset-worth-${id}`).value = cols[2] || "";
          if (cols[3])
            document.getElementById(`asset-zakat-${id}`).value = cols[3];
        } else if (section === "payments") {
          addPaymentRow();
          const id = paymentRowCount;
          document.getElementById(`payment-date-${id}`).value = cols[0] || "";
          document.getElementById(`payment-how-${id}`).value = cols[1] || "";
          document.getElementById(`payment-amount-${id}`).value =
            cols[2] || "";
        }
      }

      calculateTotals();
      alert("Data imported successfully!");
    } catch (error) {
      alert("Error importing file. Please make sure it's a valid CSV file.");
    }
  };
  reader.readAsText(file);
  event.target.value = "";
}

// Splits a single CSV line into an array of values, respecting quoted fields
function parseCSVLine(line) {
  const result = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    if (line[i] === '"') {
      inQuotes = !inQuotes;
    } else if (line[i] === "," && !inQuotes) {
      result.push(current);
      current = "";
    } else {
      current += line[i];
    }
  }
  result.push(current);
  return result;
}
