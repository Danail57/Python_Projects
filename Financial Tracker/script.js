const EUR_TO_USD = 1.08;

let currentLang = 'bg';
let currentCurrency = 'EUR';

const translations = {
    bg: {
        carPrice: 'Цена на автомобила',
        annualRate: 'Годишна лихва',
        annualRatePercent: 'Годишна лихва (%)',
        monthlyPayment: 'Месечна вноска',
        timeHorizon: 'Времеви хоризонт (години)',
        remainingDebt: 'Оставащ дълг',
        yearsFromToday: 'Години от днес',
        adjustParams: 'Коригирайте параметрите на лизинга',
        seriesWithInterest: 'Оставащ дълг (с лихва)',
        seriesZeroInterest: 'Оставащ дълг (0% лихва)',
        remainingAfter: (years) => `Оставащ дълг след ${years} г.`,
        exchangeRateText: (rate) => `Валутен курс: 1 € = ${rate} $`,
        predictionMessage: (years, months) => {
            if (years === 0 && months === 0) return `Вноската е твърде малка за покриване на лихвата!`;
            let res = `🔮 **Прогноза:** При тази вноска ще изплатите напълно колата за **`;
            if (years > 0) res += `${years} год. `;
            if (months > 0 || years === 0) res += `${months} мес.`;
            res += `**`;
            return res;
        },
        footerText: (rate, monthly, currName) =>
            `*Сравнение на остатъчния дълг при ${rate}% годишна лихва спрямо безлихвено изплащане при вноска от ${monthly} ${currName}/месец.`,
        currencyName: { EUR: 'евро', USD: 'долара' }
    },
    en: {
        carPrice: 'Car Price',
        annualRate: 'Annual Interest Rate',
        annualRatePercent: 'Annual Interest Rate (%)',
        monthlyPayment: 'Monthly Payment',
        timeHorizon: 'Time Horizon (Years)',
        remainingDebt: 'Remaining Debt',
        yearsFromToday: 'Years from Today',
        adjustParams: 'Adjust Lease Parameters',
        seriesWithInterest: 'Remaining Debt (with interest)',
        seriesZeroInterest: 'Remaining Debt (0% interest)',
        remainingAfter: (years) => `Remaining debt after ${years} yr.`,
        exchangeRateText: (rate) => `Exchange rate: 1 € = ${rate} $`,
        predictionMessage: (years, months) => {
            if (years === 0 && months === 0) return `Monthly payment is too low to cover the interest!`;
            let res = `🔮 **Forecast:** At this rate, you will fully pay off the car in **`;
            if (years > 0) res += `${years} yr. `;
            if (months > 0 || years === 0) res += `${months} mo.`;
            res += `**`;
            return res;
        },
        footerText: (rate, monthly, currName) =>
            `*Comparison of remaining debt at ${rate}% annual interest rate vs. 0% interest with a ${currName}${monthly}/month payment.`,
        currencyName: { EUR: '€', USD: '$' }
    }
};

const sliders = {
    initial: document.getElementById('slider-initial'),
    monthly: document.getElementById('slider-monthly'),
    rate: document.getElementById('slider-rate'),
    years: document.getElementById('slider-years')
};

const numbers = {
    initial: document.getElementById('num-initial'),
    monthly: document.getElementById('num-monthly'),
    rate: document.getElementById('num-rate'),
    years: document.getElementById('num-years')
};

const displayPrice = document.getElementById('display-price');
const displayRate = document.getElementById('display-rate');
const displayRemaining = document.getElementById('display-remaining');
const displayRemainingLabel = document.getElementById('display-remaining-label');
const footerNote = document.getElementById('footer-note');
const exchangeRateInfo = document.getElementById('exchange-rate-info');
const predictionText = document.getElementById('prediction-text');

function getCurrencySymbol() {
    return currentCurrency === 'EUR' ? '€' : '$';
}

const ctx = document.getElementById('leaseChart').getContext('2d');

const leaseChart = new Chart(ctx, {
    type: 'line',
    data: {
        labels: [],
        datasets: [
            {
                label: translations.bg.seriesWithInterest,
                data: [],
                borderColor: '#7eb6ff',
                backgroundColor: 'rgba(126, 182, 255, 0.16)',
                borderWidth: 2,
                fill: true,
                tension: 0.1,
                pointRadius: 0,
                pointHoverRadius: 5
            },
            {
                label: translations.bg.seriesZeroInterest,
                data: [],
                borderColor: '#4ade80',
                backgroundColor: 'transparent',
                borderWidth: 2,
                fill: false,
                tension: 0.1,
                pointRadius: 0,
                pointHoverRadius: 5
            }
        ]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
            mode: 'index',
            intersect: false,
        },
        plugins: {
            legend: {
                position: 'bottom',
                labels: {
                    color: '#d1d5db',
                    usePointStyle: true,
                    pointStyle: 'rectRounded',
                    padding: 20
                }
            },
            tooltip: {
                callbacks: {
                    label: function(context) {
                        const sym = getCurrencySymbol();
                        return `${context.dataset.label}: ${sym}${Math.round(context.parsed.y).toLocaleString('en-US')}`;
                    }
                }
            }
        },
        scales: {
            x: {
                grid: { display: false },
                ticks: { color: '#9ca3af' }
            },
            y: {
                beginAtZero: true,
                grid: {
                    color: '#262626',
                    borderDash: [4, 4]
                },
                ticks: {
                    color: '#9ca3af',
                    callback: function(value) {
                        const sym = getCurrencySymbol();
                        return value >= 1000 ? sym + (value / 1000).toFixed(value % 1000 === 0 ? 0 : 1) + 'K' : sym + value;
                    }
                }
            }
        }
    }
});

function applyLanguage() {
    const t = translations[currentLang];
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (t[key]) el.textContent = t[key];
    });
    exchangeRateInfo.textContent = t.exchangeRateText(EUR_TO_USD);
    leaseChart.data.datasets[0].label = t.seriesWithInterest;
    leaseChart.data.datasets[1].label = t.seriesZeroInterest;
}

function updateSimulation() {
    const t = translations[currentLang];
    const sym = getCurrencySymbol();

    const initial = Math.max(0, parseFloat(numbers.initial.value) || 0);
    const monthly = Math.max(0, parseFloat(numbers.monthly.value) || 0);
    const rate = Math.max(0, parseFloat(numbers.rate.value) || 0);
    const yearsHorizon = Math.max(1, Math.min(50, parseInt(numbers.years.value) || 1));

    document.querySelectorAll('.currency-symbol').forEach(el => {
        el.textContent = sym;
    });

    displayPrice.textContent = `${sym}${Math.round(initial).toLocaleString('en-US')}`;
    displayRate.textContent = `${rate}%`;
    displayRemainingLabel.textContent = t.remainingAfter(yearsHorizon);

    // Изчисляване на точното време за пълно изплащане (пресказващо съобщение)
    const monthlyRate = (rate / 100) / 12;
    let totalMonthsToPayOff = 0;

    if (monthlyRate === 0) {
        if (monthly > 0) totalMonthsToPayOff = Math.ceil(initial / monthly);
    } else {
        if (monthly > initial * monthlyRate) {
            // n = -ln(1 - (P * r) / PMT) / ln(1 + r)
            const nExact = -Math.log(1 - (initial * monthlyRate) / monthly) / Math.log(1 + monthlyRate);
            totalMonthsToPayOff = Math.ceil(nExact);
        } else {
            totalMonthsToPayOff = 0; // Непокриваща лихвата вноска
        }
    }

    const predYears = Math.floor(totalMonthsToPayOff / 12);
    const predMonths = totalMonthsToPayOff % 12;
    predictionText.innerHTML = t.predictionMessage(predYears, predMonths);

    // Генериране на данни за графиката спрямо избрания времеви хоризонт
    const labels = [];
    const dataWithInterest = [];
    const dataZeroInterest = [];

    for (let yr = 0; yr <= yearsHorizon; yr++) {
        labels.push(yr);
        const monthsElapsed = yr * 12;

        const remZero = Math.max(0, initial - monthly * monthsElapsed);
        dataZeroInterest.push(remZero);

        let remWithInterest = 0;
        if (monthlyRate > 0) {
            const factor = Math.pow(1 + monthlyRate, monthsElapsed);
            remWithInterest = Math.max(0, initial * factor - monthly * ((factor - 1) / monthlyRate));
        } else {
            remWithInterest = remZero;
        }
        dataWithInterest.push(remWithInterest);
    }

    const finalDebt = Math.round(dataWithInterest[dataWithInterest.length - 1]);
    displayRemaining.textContent = `${sym}${finalDebt.toLocaleString('en-US')}`;

    const currLabel = t.currencyName[currentCurrency];
    footerNote.textContent = t.footerText(rate, Math.round(monthly), currLabel);

    leaseChart.data.labels = labels;
    leaseChart.data.datasets[0].data = dataWithInterest;
    leaseChart.data.datasets[1].data = dataZeroInterest;
    leaseChart.update();
}

// Превключване на валута
document.querySelectorAll('[data-currency]').forEach(btn => {
    btn.addEventListener('click', () => {
        const selectedCurrency = btn.getAttribute('data-currency');
        if (selectedCurrency === currentCurrency) return;

        const multiplier = selectedCurrency === 'USD' ? EUR_TO_USD : (1 / EUR_TO_USD);
        const newInitial = Math.round((parseFloat(numbers.initial.value) || 0) * multiplier);
        const newMonthly = Math.round((parseFloat(numbers.monthly.value) || 0) * multiplier);

        sliders.initial.max = selectedCurrency === 'USD' ? Math.round(50000 * EUR_TO_USD) : 50000;
        sliders.monthly.max = selectedCurrency === 'USD' ? Math.round(1500 * EUR_TO_USD) : 1500;

        numbers.initial.value = newInitial;
        sliders.initial.value = newInitial;
        numbers.monthly.value = newMonthly;
        sliders.monthly.value = newMonthly;

        currentCurrency = selectedCurrency;
        document.querySelectorAll('[data-currency]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        updateSimulation();
    });
});

// Превключване на език
document.querySelectorAll('[data-lang]').forEach(btn => {
    btn.addEventListener('click', () => {
        const selectedLang = btn.getAttribute('data-lang');
        if (selectedLang === currentLang) return;

        currentLang = selectedLang;
        document.querySelectorAll('[data-lang]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        applyLanguage();
        updateSimulation();
    });
});

Object.keys(sliders).forEach(key => {
    sliders[key].addEventListener('input', () => {
        numbers[key].value = sliders[key].value;
        updateSimulation();
    });

    numbers[key].addEventListener('input', () => {
        const val = parseFloat(numbers[key].value);
        if (!isNaN(val)) sliders[key].value = val;
        updateSimulation();
    });

    numbers[key].addEventListener('blur', () => {
        if (numbers[key].value === '' || parseFloat(numbers[key].value) < 0) {
            numbers[key].value = sliders[key].min;
            sliders[key].value = sliders[key].min;
            updateSimulation();
        }
    });
});

applyLanguage();
updateSimulation();