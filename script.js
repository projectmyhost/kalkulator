const displayEl = document.querySelector('.display');
const buttons = Array.from(document.querySelectorAll('.btn'));

let current = '0';
let previous = null;
let operator = null;
let shouldResetDisplay = false;
let lastButtonWasOperator = false;
let lastButtonWasEquals = false;

function updateDisplay() {
    // Batasi panjang display
    if (current.length > 10) {
        // Jika terlalu panjang, tampilkan notasi ilmiah atau potong
        const num = parseFloat(current);
        if (Math.abs(num) > 9999999999 || Math.abs(num) < 0.000000001) {
            displayEl.textContent = num.toExponential(6);
            return;
        }
        // Potong desimal jika terlalu panjang
        if (current.includes('.')) {
            const [integer, decimal] = current.split('.');
            if (integer.length >= 10) {
                displayEl.textContent = parseFloat(current).toExponential(6);
                return;
            }
            const maxDecimal = 10 - integer.length - 1;
            displayEl.textContent = parseFloat(current).toFixed(Math.min(maxDecimal, 8));
            return;
        }
        // Potong angka integer
        displayEl.textContent = current.substring(0, 10);
        return;
    }
    
    // Format angka dengan pemisah ribuan (untuk tampilan yang lebih baik)
    if (!current.includes('Error')) {
        const num = parseFloat(current);
        if (Math.abs(num) >= 1000) {
            displayEl.textContent = num.toLocaleString('id-ID', {
                maximumFractionDigits: 8
            });
            return;
        }
    }
    
    displayEl.textContent = current;
}

function inputDigit(d) {
    if (lastButtonWasEquals) {
        current = d;
        lastButtonWasEquals = false;
        shouldResetDisplay = false;
    } else if (shouldResetDisplay) {
        current = d;
        shouldResetDisplay = false;
    } else {
        // Batasi panjang input
        if (current.length >= 12) return;
        
        // Jika display menampilkan 0, ganti dengan digit baru
        if (current === '0' || current === '-0') {
            current = current === '-0' ? '-' + d : d;
        } else {
            current += d;
        }
    }
    
    lastButtonWasOperator = false;
    updateDisplay();
}

function inputDecimal() {
    if (lastButtonWasEquals) {
        current = '0.';
        lastButtonWasEquals = false;
        shouldResetDisplay = false;
    } else if (shouldResetDisplay) {
        current = '0.';
        shouldResetDisplay = false;
    } else {
        // Batasi panjang input
        if (current.length >= 12) return;
        
        if (!current.includes('.')) {
            current += '.';
        }
    }
    
    lastButtonWasOperator = false;
    updateDisplay();
}

function clearAll() {
    current = '0';
    previous = null;
    operator = null;
    shouldResetDisplay = false;
    lastButtonWasOperator = false;
    lastButtonWasEquals = false;
    updateDisplay();
}

function toggleSign() {
    if (current === '0' || current === 'Error') return;
    
    if (current.startsWith('-')) {
        current = current.slice(1);
    } else {
        current = '-' + current;
    }
    
    updateDisplay();
}

function percent() {
    if (current === 'Error') return;
    
    const value = parseFloat(current);
    // Kalkulator smartphone biasanya menghitung persen dari hasil sebelumnya
    if (operator && previous !== null) {
        current = String((parseFloat(previous) * value / 100));
    } else {
        current = String(value / 100);
    }
    
    updateDisplay();
}

function calculate(a, b, op) {
    a = Number(a);
    b = Number(b);
    
    // Untuk hasil desimal yang panjang, batasi presisi
    let result;
    switch (op) {
        case '+':
            result = a + b;
            break;
        case '-':
            result = a - b;
            break;
        case '×':
            result = a * b;
            break;
        case '÷':
            if (b === 0) return 'Error';
            result = a / b;
            break;
        default:
            return b;
    }
    
    // Handle precision errors
    if (Math.abs(result) < 1e-10) result = 0;
    
    // Konversi ke string dengan presisi yang wajar
    const resultStr = String(result);
    
    // Jika hasilnya desimal yang sangat panjang, batasi
    if (resultStr.includes('.') && resultStr.split('.')[1].length > 8) {
        return String(parseFloat(result.toFixed(8)));
    }
    
    return resultStr;
}

function handleOperator(nextOp) {
    if (current === 'Error') {
        operator = null;
        previous = null;
        shouldResetDisplay = true;
        return;
    }
    
    if (operator && !shouldResetDisplay && !lastButtonWasOperator) {
        const result = calculate(previous, current, operator);
        current = String(result);
        updateDisplay();
        previous = current === 'Error' ? null : current;
    } else if (!lastButtonWasOperator) {
        previous = current;
    }
    
    operator = nextOp === '=' ? null : nextOp;
    shouldResetDisplay = true;
    lastButtonWasOperator = nextOp !== '=';
    lastButtonWasEquals = nextOp === '=';
}

// Event listener untuk tombol
buttons.forEach(btn => {
    btn.addEventListener('click', () => {
        const val = btn.textContent.trim();

        if (/^[0-9]$/.test(val)) {
            inputDigit(val);
            return;
        }

        if (val === '.') {
            inputDecimal();
            return;
        }

        if (val === 'AC') {
            clearAll();
            return;
        }

        if (val === '+/-') {
            toggleSign();
            return;
        }

        if (val === '%') {
            percent();
            return;
        }

        if (val === '=') {
            if (operator && previous !== null) {
                handleOperator('=');
            }
            return;
        }

        // Operator lainnya
        if (['÷','×','−','+'].includes(val)) {
            // Konversi simbol minus yang unicode
            const op = val === '−' ? '-' : val;
            handleOperator(op === '-' ? '-' : val);
            return;
        }
    });
});

// Support keyboard input
document.addEventListener('keydown', (e) => {
    const key = e.key;
    
    if (/^[0-9]$/.test(key)) {
        const btn = buttons.find(b => b.textContent.trim() === key);
        if (btn) btn.click();
    } else if (key === '.') {
        const btn = buttons.find(b => b.textContent.trim() === '.');
        if (btn) btn.click();
    } else if (key === '+' || key === '-') {
        // Cari tombol yang sesuai
        const btn = buttons.find(b => {
            const text = b.textContent.trim();
            return text === key || (key === '-' && text === '−');
        });
        if (btn) btn.click();
    } else if (key === '*') {
        const btn = buttons.find(b => b.textContent.trim() === '×');
        if (btn) btn.click();
    } else if (key === '/') {
        const btn = buttons.find(b => b.textContent.trim() === '÷');
        if (btn) btn.click();
    } else if (key === 'Enter' || key === '=') {
        const btn = buttons.find(b => b.textContent.trim() === '=');
        if (btn) btn.click();
    } else if (key === 'Escape' || key === 'Delete') {
        const btn = buttons.find(b => b.textContent.trim() === 'AC');
        if (btn) btn.click();
    } else if (key === '%') {
        const btn = buttons.find(b => b.textContent.trim() === '%');
        if (btn) btn.click();
    } else if (key === 'Backspace') {
        // Backspace menghapus digit terakhir
        if (current !== '0' && current !== 'Error') {
            if (current.length === 1 || (current.length === 2 && current.startsWith('-'))) {
                current = '0';
            } else {
                current = current.slice(0, -1);
            }
            updateDisplay();
        }
    }
});

// Animasi klik pada tombol
buttons.forEach(btn => {
    btn.addEventListener('mousedown', () => {
        btn.style.opacity = '0.8';
    });
    
    btn.addEventListener('mouseup', () => {
        btn.style.opacity = '1';
    });
    
    btn.addEventListener('mouseleave', () => {
        btn.style.opacity = '1';
    });
});

updateDisplay();