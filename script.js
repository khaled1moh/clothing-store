// --- 1. الاتصال بـ "المخزن" (Supabase) ---
const SUPABASE_URL = 'https://evtoyiuefkhnpbdzdejp.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV2dG95aXVlZmtobnBiZHpkZWpwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIxODQ2MzgsImV4cCI6MjA3Nzc2MDYzOH0.NT27QEgQgAoOMhJZ7-SBGoCp5PoFNiPGRfkk_t6sdlM';
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// --- 2. تشغيل الكود المناسب للصفحة الحالية ---
document.addEventListener('DOMContentLoaded', () => {
    // التحقق إذا كنا في الصفحة الرئيسية (عن طريق وجود #category-grid)
    if (document.getElementById('category-grid')) {
        loadCategories();
    }
    
    // التحقق إذا كنا في صفحة المنتجات (عن طريق وجود #product-rows-container)
    if (document.getElementById('product-rows-container')) {
        loadProducts();
    }
});


// --- 3. وظائف الصفحة الرئيسية (index.html) ---

async function loadCategories() {
    const categoryGrid = document.getElementById('category-grid');
    try {
        // اطلب من "المخزن": "اختر كل شيء من جدول (categories)"
        const { data, error } = await supabase
            .from('categories')
            .select('*');

        if (error) throw error;
        
        categoryGrid.innerHTML = ''; // تنظيف أي محتوى مؤقت

        // إنشاء بطاقة لكل صنف يأتي من قاعدة البيانات
        data.forEach(category => {
            const card = document.createElement('a');
            card.className = 'category-card';
            
            // يرسل ID واسم الصنف إلى الصفحة التالية
            card.href = `products.html?category_id=${category.id}&category_name=${encodeURIComponent(category.name)}`;
            
            if (category.image_url) {
                card.style.backgroundImage = `url(${category.image_url})`;
            } else {
                card.style.backgroundColor = '#f4f4f4'; // لون افتراضي
            }

            card.innerHTML = `
                <div class="card-content">
                    <h3>${category.name}</h3>
                </div>
            `;
            categoryGrid.appendChild(card);
        });

    } catch (error) {
        console.error('خطأ في جلب الأصناف:', error.message);
        categoryGrid.innerHTML = '<p>حدث خطأ أثناء تحميل الأصناف. حاول تحديث الصفحة.</p>';
    }
}


// --- 4. وظائف صفحة المنتجات (products.html) ---
// (هذه هي النسخة المحدثة التي طلبتها)

async function loadProducts() {
    const categoryTitle = document.getElementById('category-title');
    const productRowsContainer = document.getElementById('product-rows-container');

    try {
        // --- الخطوة 1: قراءة الـ ID والاسم من رابط الصفحة (URL) ---
        const urlParams = new URLSearchParams(window.location.search);
        const categoryId = urlParams.get('category_id');
        const categoryName = decodeURIComponent(urlParams.get('category_name'));

        if (!categoryId) {
            categoryTitle.textContent = 'الصنف غير محدد';
            return;
        }

        categoryTitle.textContent = `تشكيلة ${categoryName}`;

        // --- الخطوة 2: جلب المنتجات التي تنتمي لهذا الصنف ---
        const { data: products, error: productsError } = await supabase
            .from('products')
            .select('*')
            .eq('category_id', categoryId); // (تأكدنا أن هذا العمود صحيح)

        if (productsError) throw productsError;
        
        if (products.length === 0) {
             productRowsContainer.innerHTML = '<p>لا توجد منتجات في هذا الصنف حاليًا.</p>';
             return;
        }

        // --- الخطوة 3: جلب الصور لكل منتج ---
        for (const product of products) {
            
            const productRow = document.createElement('section');
            productRow.className = 'product-row';
            
            const { data: images, error: imagesError } = await supabase
                .from('product_images')
                .select('*')
                .eq('product_id', product.id);

            if (imagesError) throw imagesError;

            // --- 💡 التعديل: بناء السلايدر (image-carousel) ---
            let carouselHTML = '';
            images.forEach(image => {
                
                // دمج اسم المنتج مع وصف الصورة (إن وجد)
                const fullItemName = `${product.name} ${image.description ? `(${image.description})` : ''}`;

                carouselHTML += `
                    <div class="product-item">
                        <img src="${image.image_url}" alt="${image.description || product.name}">
                        <p class="item-name">${fullItemName}</p>
                        ${image.price ? `<p class="item-price">${image.price} شيكل</p>` : ''}
                        
                        <a href="https://wa.me/972599092100?text=أريد%20الاستفسار%20عن%20${encodeURIComponent(fullItemName)}" 
                           target="_blank" 
                           class="whatsapp-button product-item-button">
                            اطلب هذا
                        </a>
                    </div>
                `;
            });

            // --- 💡 التعديل: بناء الصف (بدون الزر القديم) ---
            productRow.innerHTML = `
                <h3>${product.name}</h3>
                <p>${product.description || ''}</p>
                <div class="image-carousel">
                    ${carouselHTML.length > 0 ? carouselHTML : '<p>لا توجد صور لعرضها لهذا المنتج.</p>'}
                </div>
                `;
            
            productRowsContainer.appendChild(productRow);
        }

    } catch (error) {
        console.error('خطأ في جلب المنتجات:', error.message);
        categoryTitle.textContent = 'حدث خطأ أثناء تحميل المنتجات.';
    }
}