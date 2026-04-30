document.addEventListener('DOMContentLoaded', () => {

    // HTML要素の取得
    const wizardDiv = document.getElementById('setup-wizard');
    const dashboardDiv = document.getElementById('main-dashboard');
    const calcBtn = document.getElementById('calculate-bmr-btn');
    const displayBmr = document.getElementById('display-bmr');
    const resetBtn = document.getElementById('reset-btn');
    const recordForm = document.getElementById('record-form');

    // ナビゲーションとページ
    const navItems = document.querySelectorAll('.nav-item');
    const pages = document.querySelectorAll('.page');

    // 状態管理変数
    let currentBMR = parseFloat(localStorage.getItem('userBMR')) || 0;
    let currentDate = new Date();
    let selectedCalendarDate = new Date();
    let chartInstance = null;

    // ==========================================
    // アプリの初期化
    // ==========================================
    if (currentBMR) {
        // 設定済みの場合：アプリ画面を表示
        wizardDiv.classList.add('hidden');
        dashboardDiv.classList.remove('hidden');
        displayBmr.textContent = Math.round(currentBMR);
        initApp();
    } else {
        // 初回起動の場合：ウィザードを表示
        wizardDiv.classList.remove('hidden');
    }

    // ==========================================
    // ウィザードの計算処理
    // ==========================================
    calcBtn.addEventListener('click', () => {
        const gender = document.getElementById('gender').value;
        const age = parseFloat(document.getElementById('age').value);
        const height = parseFloat(document.getElementById('height').value);
        const weight = parseFloat(document.getElementById('weight').value);

        if (!age || !height || !weight) {
            alert('年齢、身長、体重をすべて入力してください。');
            return;
        }

        // ハリス・ベネディクト方程式による基礎代謝の計算
        if (gender === 'male') {
            currentBMR = 13.397 * weight + 4.799 * height - 5.677 * age + 88.362;
        } else {
            currentBMR = 9.247 * weight + 3.098 * height - 4.330 * age + 447.593;
        }

        localStorage.setItem('userBMR', currentBMR);

        wizardDiv.classList.add('hidden');
        dashboardDiv.classList.remove('hidden');
        displayBmr.textContent = Math.round(currentBMR);
        initApp();
    });

    // ==========================================
    // リセット処理
    // ==========================================
    resetBtn.addEventListener('click', () => {
        if (confirm('設定とすべての記録をリセットして最初からやり直しますか？\n（この操作は取り消せません）')) {
            localStorage.clear();
            location.reload();
        }
    });

    // ==========================================
    // アプリのメイン初期化処理
    // ==========================================
    function initApp() {
        initializeCategories();

        // 日付入力欄に今日の日付をセット
        const todayStr = getLocalYMD(new Date());
        document.getElementById('record-date').value = todayStr;
        document.getElementById('chart-date').value = todayStr;

        // カテゴリーのドロップダウンをセット
        updateCategoryOptions('in');
        document.getElementById('record-type').addEventListener('change', (e) => {
            updateCategoryOptions(e.target.value);
        });

        // ボトムナビゲーションの切り替え処理
        navItems.forEach(item => {
            item.addEventListener('click', () => {
                const target = item.getAttribute('data-target');

                // アクティブ状態の切り替え
                navItems.forEach(nav => nav.classList.remove('active'));
                item.classList.add('active');

                // ページの切り替え
                pages.forEach(page => {
                    if (page.id === target) {
                        page.classList.remove('hidden');
                        page.classList.add('active');
                    } else {
                        page.classList.add('hidden');
                        page.classList.remove('active');
                    }
                });

                // スクロール位置を一番上に戻す
                const contentArea = document.querySelector('.content-area');
                if (contentArea) {
                    contentArea.scrollTop = 0;
                }

                // ページ固有のレンダリング
                if (target === 'page-calendar') {
                    renderCalendar();
                } else if (target === 'page-chart') {
                    // display:blockが適用されるのを少し待ってからグラフを描画（Chart.jsのサイズ計算のため）
                    setTimeout(() => {
                        renderChart(document.getElementById('chart-date').value);
                    }, 50);
                }
            });
        });

        // フォーム送信（記録追加）処理
        recordForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const type = document.getElementById('record-type').value;
            const date = document.getElementById('record-date').value;
            const category = document.getElementById('record-category').value;
            const calories = document.getElementById('record-calories').value;
            const memo = document.getElementById('record-memo').value;

            addRecord(date, type, category, calories, memo);

            // 入力欄をクリア
            document.getElementById('record-calories').value = '';
            document.getElementById('record-memo').value = '';

            // サマリーを再描画
            renderDashboard(date);
            alert('記録を追加しました！');
        });

        // グラフの日付変更
        document.getElementById('chart-date').addEventListener('change', (e) => {
            renderChart(e.target.value);
        });

        // 初回のサマリー描画
        renderDashboard(todayStr);
    }

    // ==========================================
    // データ管理・ヘルパー関数
    // ==========================================

    // カテゴリーの初期データを保存
    function initializeCategories() {
        if (!localStorage.getItem('inCategories')) {
            localStorage.setItem('inCategories', JSON.stringify(['朝食', '昼食', '夕食', '間食', '飲み物', 'その他']));
        }
        if (!localStorage.getItem('outCategories')) {
            localStorage.setItem('outCategories', JSON.stringify(['ウォーキング', 'ランニング', '筋トレ', '家事', 'その他']));
        }
    }

    // 選択されたタイプ（IN/OUT）に応じてカテゴリー選択肢を更新
    function updateCategoryOptions(type) {
        const select = document.getElementById('record-category');
        select.innerHTML = '';
        const key = type === 'in' ? 'inCategories' : 'outCategories';
        const cats = JSON.parse(localStorage.getItem(key)) || [];
        cats.forEach(cat => {
            const option = document.createElement('option');
            option.value = cat;
            option.textContent = cat;
            select.appendChild(option);
        });
    }

    // Dateオブジェクトから YYYY-MM-DD 形式の文字列を作成
    function getLocalYMD(dateObj) {
        const y = dateObj.getFullYear();
        const m = String(dateObj.getMonth() + 1).padStart(2, '0');
        const d = String(dateObj.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }

    // 保存されている記録をすべて取得
    function getRecords() {
        return JSON.parse(localStorage.getItem('calorieRecords')) || {};
    }

    // 新しい記録を追加して保存
    function addRecord(date, type, category, calories, memo) {
        const records = getRecords();
        if (!records[date]) {
            records[date] = { in: [], out: [] };
        }
        records[date][type].push({
            id: Date.now(),
            category,
            calories: Number(calories),
            memo
        });
        localStorage.setItem('calorieRecords', JSON.stringify(records));
    }

    // 指定した日付の合計カロリーを計算
    function calcDailyTotals(dateStr) {
        const records = getRecords();
        const dayData = records[dateStr] || { in: [], out: [] };

        const totalIn = dayData.in.reduce((sum, item) => sum + item.calories, 0);
        const exerciseOut = dayData.out.reduce((sum, item) => sum + item.calories, 0);
        // 燃焼(OUT)の合計には、必ず基礎代謝を加算する
        const totalOut = exerciseOut + Math.round(currentBMR);

        return { totalIn, totalOut, exerciseOut, dayData };
    }

    // 入力ページのサマリー（合計値）を更新
    function renderDashboard(dateStr) {
        const { totalIn, totalOut } = calcDailyTotals(dateStr);
        const balance = totalIn - totalOut;

        document.getElementById('total-in').innerHTML = `${totalIn} <span class="unit">kcal</span>`;
        document.getElementById('total-out').innerHTML = `${totalOut} <span class="unit">kcal</span>`;

        const balanceEl = document.getElementById('total-balance');
        const balanceCard = balanceEl.closest('.balance-card');

        if (balance > 0) {
            balanceEl.innerHTML = `+${balance} <span class="unit">kcal</span>`;
            balanceCard.classList.remove('positive');
        } else {
            balanceEl.innerHTML = `${balance} <span class="unit">kcal</span>`;
            // ダイエット目線では、収支がマイナス（燃焼が多い）方が良いので色を変える
            balanceCard.classList.add('positive');
        }
    }

    // ==========================================
    // カレンダーの描画処理
    // ==========================================
    const prevMonthBtn = document.getElementById('prev-month');
    const nextMonthBtn = document.getElementById('next-month');

    prevMonthBtn.addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() - 1);
        renderCalendar();
    });

    nextMonthBtn.addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() + 1);
        renderCalendar();
    });

    function renderCalendar() {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();

        document.getElementById('calendar-month-year').textContent = `${year}年 ${month + 1}月`;

        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);

        const grid = document.getElementById('calendar-grid');
        grid.innerHTML = '';

        // 1日より前の空白セルを追加
        for (let i = 0; i < firstDay.getDay(); i++) {
            const div = document.createElement('div');
            div.className = 'calendar-day empty';
            grid.appendChild(div);
        }

        const records = getRecords();
        const selectedYMD = getLocalYMD(selectedCalendarDate);

        // 日付セルを追加
        for (let d = 1; d <= lastDay.getDate(); d++) {
            const dayDate = new Date(year, month, d);
            const dateStr = getLocalYMD(dayDate);

            const div = document.createElement('div');
            div.className = 'calendar-day';

            if (dateStr === selectedYMD) {
                div.classList.add('selected');
            }

            const dayNum = document.createElement('div');
            dayNum.className = 'day-num';
            dayNum.textContent = d;
            div.appendChild(dayNum);

            // 記録がある場合はドットを表示
            if (records[dateStr]) {
                const dots = document.createElement('div');
                dots.className = 'day-dots';
                if (records[dateStr].in.length > 0) {
                    const dotIn = document.createElement('div');
                    dotIn.className = 'dot in';
                    dots.appendChild(dotIn);
                }
                if (records[dateStr].out.length > 0) {
                    const dotOut = document.createElement('div');
                    dotOut.className = 'dot out';
                    dots.appendChild(dotOut);
                }
                div.appendChild(dots);
            }

            // 日付をクリックしたときの処理
            div.addEventListener('click', () => {
                selectedCalendarDate = dayDate;
                renderCalendar(); // 選択状態を更新するために再描画
                renderDayDetails(dateStr);
            });

            grid.appendChild(div);
        }

        // 選択された日の詳細リストを表示
        renderDayDetails(selectedYMD);
    }

    // カレンダー下の詳細リストを描画
    function renderDayDetails(dateStr) {
        const parts = dateStr.split('-');
        document.getElementById('selected-date-title').innerHTML = `<span class="material-icons-round" style="font-size: 20px;">event_note</span> ${parts[1]}月${parts[2]}日の記録`;

        const list = document.getElementById('day-records-list');
        list.innerHTML = '';

        const { dayData } = calcDailyTotals(dateStr);
        const allRecords = [];

        dayData.in.forEach(r => allRecords.push({ ...r, type: 'in' }));
        dayData.out.forEach(r => allRecords.push({ ...r, type: 'out' }));

        // 登録順（ID=タイムスタンプ順）に並び替え
        allRecords.sort((a, b) => a.id - b.id);

        if (allRecords.length === 0) {
            list.innerHTML = '<div class="no-records">この日の記録はありません</div>';
            return;
        }

        allRecords.forEach(r => {
            const div = document.createElement('div');
            div.className = 'record-item';

            const typeLabel = r.type === 'in' ? '摂取' : '燃焼';
            const catClass = r.type === 'in' ? 'in-type' : 'out-type';
            const sign = r.type === 'in' ? '+' : '-';

            div.innerHTML = `
                <div class="record-info">
                    <span class="record-cat ${catClass}">${typeLabel}: ${r.category}</span>
                    ${r.memo ? `<span class="record-memo">${r.memo}</span>` : ''}
                </div>
                <div class="record-cal ${catClass}">${sign}${r.calories} kcal</div>
            `;
            list.appendChild(div);
        });
    }

    // ==========================================
    // グラフ（Chart.js）の描画処理
    // ==========================================
    function renderChart(dateStr) {
        const ctx = document.getElementById('calorie-chart').getContext('2d');

        // 既存のグラフがあれば破棄する
        if (chartInstance) {
            chartInstance.destroy();
        }

        const { totalIn, exerciseOut, totalOut } = calcDailyTotals(dateStr);
        const bmr = Math.round(currentBMR);
        const balance = totalIn - totalOut;

        // 収支カードの更新
        const chartBalanceEl = document.getElementById('chart-total-balance');
        const chartBalanceCard = document.getElementById('chart-balance-card-container');

        if (balance > 0) {
            chartBalanceEl.innerHTML = `+${balance} <span class="unit">kcal</span>`;
            chartBalanceCard.className = 'chart-balance-card negative'; // 摂取オーバーは赤系
        } else {
            chartBalanceEl.innerHTML = `${balance} <span class="unit">kcal</span>`;
            chartBalanceCard.className = 'chart-balance-card positive'; // マイナス（燃焼超過）は緑系
        }

        // データが0の場合はグレーの空グラフを表示
        const hasData = totalIn > 0 || exerciseOut > 0;

        chartInstance = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['摂取 (IN)', '運動で燃焼 (OUT)', '基礎代謝'],
                datasets: [{
                    data: hasData ? [totalIn, exerciseOut, bmr] : [1],
                    backgroundColor: hasData ? [
                        '#64B5F6', // 摂取：ブルー
                        '#e2554eff', // 運動：レッド
                        '#FFD54F'  // 基礎代謝：イエロー
                    ] : ['#E0E0E0'],
                    borderWidth: 2,
                    borderColor: '#ffffff',
                    hoverOffset: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '65%', // ドーナツの太さ
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            font: {
                                family: "'Nunito', 'M PLUS Rounded 1c', sans-serif"
                            }
                        }
                    },
                    tooltip: {
                        enabled: hasData,
                        callbacks: {
                            label: function (context) {
                                let label = context.label || '';
                                if (label) {
                                    label += ': ';
                                }
                                if (context.parsed !== null) {
                                    label += context.parsed + ' kcal';
                                }
                                return label;
                            }
                        }
                    }
                }
            }
        });
    }

});
