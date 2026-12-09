
document.addEventListener("DOMContentLoaded", function () {

    "use strict";

    // =====================================================
    // 1. KONFIGURASI DAN VARIABEL
    // =====================================================

    const STORAGE_KEY = "kampusUpdateSerangPublications";
    const FALLBACK_IMAGE = "images/hero-kampus.jpg";

    let baseNews = [];
    let baseArticles = [];
    let baseAnnouncements = [];

    let allNews = [];
    let allArticles = [];
    let allAnnouncements = [];

    let activeCategory = "Semua";
    let toastTimer = null;

    const $ = window.jQuery;

    const dataStatus = document.getElementById("dataStatus");
    const newsGrid = document.getElementById("newsGrid");
    const articlesGrid = document.getElementById("articlesGrid");
    const announcementList = document.getElementById("announcementList");

    const searchInput = document.getElementById("searchInput");
    const publicationForm = document.getElementById("publicationForm");
    const managedList = document.getElementById("managedList");
    const modal = document.getElementById("publicationModal");

    // Memeriksa apakah library jQuery berhasil dimuat.
    if (typeof $ !== "function") {

        dataStatus.textContent =
            "jQuery belum berhasil dimuat. Periksa koneksi internet dan muat ulang halaman.";

        dataStatus.classList.add("error");

        return;
    }

    // =====================================================
    // 2. FUNGSI UMUM
    // =====================================================

    // Mengamankan teks sebelum dimasukkan ke HTML.
    function escapeHTML(value) {

        return String(value ?? "").replace(/[&<>"']/g, function (character) {

            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return entities[character];
        });
    }

    // Memeriksa sumber gambar.
    function safeImage(value) {

        const image = String(value || "").trim();

        if (
            image.startsWith("images/") ||
            /^https:\/\//i.test(image)
        ) {
            return image;
        }

        return FALLBACK_IMAGE;
    }

    // Memeriksa alamat URL sumber publikasi.
    function safeUrl(value) {

        if (!value) return "";

        try {

            const url = new URL(value);

            return (
                url.protocol === "https:" ||
                url.protocol === "http:"
            ) ? url.href : "";

        } catch (error) {

            return "";
        }
    }

    // Mengubah tanggal menjadi format bahasa Indonesia.
    function formatDate(value) {

        if (!value) {
            return "Tanggal tidak dicantumkan";
        }

        const date = new Date(value + "T00:00:00");

        if (Number.isNaN(date.getTime())) {
            return "Tanggal tidak tersedia";
        }

        return date.toLocaleDateString("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });
    }

    function getLocalDate() {

        const now = new Date();

        const localTime = new Date(
            now.getTime() - now.getTimezoneOffset() * 60000
        );

        return localTime.toISOString().slice(0, 10);
    }

    function publicationTypeLabel(type) {

        const labels = {
            news: "BERITA",
            article: "ARTIKEL",
            announcement: "PENGUMUMAN"
        };

        return labels[type] || "PUBLIKASI";
    }

    // =====================================================
    // 3. NOTIFIKASI
    // =====================================================

    function showToast(message) {

        $("#toast").text(message).addClass("show");

        clearTimeout(toastTimer);

        toastTimer = window.setTimeout(function () {

            $("#toast").removeClass("show");

        }, 2600);
    }

    // =====================================================
    // 4. LOCAL STORAGE
    // =====================================================

    function loadCustomPublications() {

        try {

            const saved = JSON.parse(
                localStorage.getItem(STORAGE_KEY) || "[]"
            );

            return Array.isArray(saved) ? saved : [];

        } catch (error) {

            console.error(
                "Data localStorage tidak dapat dibaca:",
                error
            );

            return [];
        }
    }

    function saveCustomPublications(items) {

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(items)
        );
    }

    // Menggabungkan data JSON dengan data tambahan pengguna.
    function refreshPublicationArrays() {

        const custom = loadCustomPublications();

        allNews = baseNews.concat(
            custom.filter(item => item.type === "news")
        );

        allArticles = baseArticles.concat(
            custom.filter(item => item.type === "article")
        );

        allAnnouncements = baseAnnouncements.concat(
            custom.filter(item => item.type === "announcement")
        );
    }

    // =====================================================
    // 5. TEMPLATE KARTU PUBLIKASI
    // =====================================================

    function createPublicationCard(item, type) {

        const title = escapeHTML(item.title);
        const category = escapeHTML(item.category || "Umum");
        const excerpt = escapeHTML(item.excerpt || "");

        const date = escapeHTML(
            item.dateLabel || formatDate(item.date)
        );

        const image = escapeHTML(
            safeImage(item.image)
        );

        const typeLabel = publicationTypeLabel(type);
        const itemId = escapeHTML(item.id);

        return `
            <article
                class="publication-card"
                data-id="${itemId}"
                data-kind="${type}"
                tabindex="0"
                role="button"
                aria-label="Buka ${title}">

                <div class="publication-image-wrap">

                    <img
                        class="publication-image"
                        src="${image}"
                        alt="${title}"
                        loading="lazy"
                        onerror="this.onerror=null;this.src='${FALLBACK_IMAGE}'">

                    <span class="publication-type">
                        ${typeLabel}
                    </span>

                </div>

                <div class="publication-body">

                    <span class="publication-category">
                        ${category}
                    </span>

                    <h3>${title}</h3>

                    <p>${excerpt}</p>

                    <div class="publication-meta">

                        <span>${date}</span>

                        <span class="publication-read">
                            Baca selengkapnya →
                        </span>

                    </div>

                </div>

            </article>
        `;
    }

    // =====================================================
    // 6. RENDER BERITA
    // =====================================================

    function renderNews() {

        const keyword = searchInput.value.trim().toLowerCase();

        const filteredNews = [];

        for (const item of allNews) {

            if (!item) continue;

            const categoryMatch =
                activeCategory === "Semua" ||
                item.category === activeCategory;

            const text = [
                item.title,
                item.excerpt,
                item.author,
                item.category
            ].join(" ").toLowerCase();

            const searchMatch = text.includes(keyword);

            if (categoryMatch && searchMatch) {
                filteredNews.push(item);
            }
        }

        const html = filteredNews.map(function (item) {

            return createPublicationCard(item, "news");

        }).join("");

        $("#newsGrid").html(html);

        if (filteredNews.length === 0) {

            $("#newsEmptyState")
                .prop("hidden", false)
                .stop(true, true)
                .fadeIn(180);

        } else {

            $("#newsEmptyState")
                .stop(true, true)
                .fadeOut(180, function () {
                    $(this).prop("hidden", true);
                });
        }
    }

    // =====================================================
    // 7. RENDER ARTIKEL
    // =====================================================

    function renderArticles() {

        const html = allArticles.map(function (item) {

            return createPublicationCard(item, "article");

        }).join("");

        $("#articlesGrid").html(html);

        if (allArticles.length === 0) {

            $("#articleEmptyState")
                .prop("hidden", false)
                .show();

        } else {

            $("#articleEmptyState")
                .hide()
                .prop("hidden", true);
        }
    }

    // =====================================================
    // 8. RENDER PENGUMUMAN
    // =====================================================

    function renderAnnouncements() {

        const html = allAnnouncements.map(function (item) {

            const displayDate =
                item.dateLabel || formatDate(item.date);

            const source = safeUrl(item.sourceUrl);

            return `
                <article
                    class="announcement-card"
                    data-id="${escapeHTML(item.id)}"
                    data-kind="announcement"
                    tabindex="0"
                    role="button">

                    <div class="announcement-date">
                        ${escapeHTML(displayDate)}
                    </div>

                    <div class="announcement-info">

                        <h3>${escapeHTML(item.title)}</h3>

                        <p>${escapeHTML(item.excerpt || "")}</p>

                        ${
                            source
                                ? `<a
                                    class="announcement-source"
                                    href="${escapeHTML(source)}"
                                    target="_blank"
                                    rel="noopener"
                                    data-source-link="true">
                                    Sumber informasi ↗
                                   </a>`
                                : ""
                        }

                    </div>

                </article>
            `;

        }).join("");

        $("#announcementList").html(html);

        if (allAnnouncements.length === 0) {

            $("#announcementEmptyState")
                .prop("hidden", false)
                .show();

        } else {

            $("#announcementEmptyState")
                .hide()
                .prop("hidden", true);
        }
    }

    // =====================================================
    // 9. TICKER BERITA TERBARU
    // =====================================================

    function renderTicker() {

        const titles = allNews.slice(0, 4).map(function (item) {
            return item.title;
        });

        $("#tickerContent").text(
            titles.length
                ? titles.join("  •  ")
                : "Belum ada berita terbaru."
        );
    }

    // =====================================================
    // 10. DAFTAR PUBLIKASI TAMBAHAN
    // =====================================================

    function renderManagementList() {

        const custom = loadCustomPublications();

        $("#publicationCount").text(custom.length);

        $("#managedList").empty();

        if (custom.length === 0) {

            $("#managedList").append(`
                <div class="management-empty">
                    Belum ada publikasi tambahan.
                    Gunakan formulir untuk menambahkan data.
                </div>
            `);

            return;
        }

        for (const item of custom) {

            const row = $(`
                <div class="managed-item" data-id="${escapeHTML(item.id)}">

                    <div>
                        <h4>${escapeHTML(item.title)}</h4>

                        <small>
                            ${publicationTypeLabel(item.type)}
                            ·
                            ${escapeHTML(item.category)}
                            ·
                            ${escapeHTML(item.author)}
                        </small>
                    </div>

                    <button
                        class="delete-button"
                        type="button"
                        data-delete-id="${escapeHTML(item.id)}">
                        Hapus
                    </button>

                </div>
            `);

            $("#managedList").append(row);
        }
    }

    // =====================================================
    // 11. RENDER SEMUA DATA
    // =====================================================

    function renderAll() {

        refreshPublicationArrays();

        renderNews();
        renderArticles();
        renderAnnouncements();
        renderTicker();
        renderManagementList();
    }

    // =====================================================
    // 12. DETAIL PUBLIKASI
    // =====================================================

    function findPublication(id, type) {

        let collection = [];

        if (type === "news") {
            collection = allNews;
        }

        if (type === "article") {
            collection = allArticles;
        }

        if (type === "announcement") {
            collection = allAnnouncements;
        }

        return collection.find(function (item) {

            return String(item.id) === String(id);

        });
    }

    function openDetail(id, type) {

        const item = findPublication(id, type);

        if (!item) {

            showToast("Detail publikasi tidak ditemukan.");

            return;
        }

        const imageElement = document.getElementById("modalImage");

        imageElement.onerror = function () {
            this.onerror = null;
            this.src = FALLBACK_IMAGE;
        };

        imageElement.src = safeImage(item.image);
        imageElement.alt = item.title || "Gambar publikasi";

        $("#modalCategory").text(
            publicationTypeLabel(type) +
            " · " +
            (item.category || "Umum")
        );

        $("#modalTitle").text(
            item.title || "Tanpa judul"
        );

        $("#modalMeta").text(
            "Penulis: " +
            (item.author || "Redaksi KampusUpdate") +
            " · " +
            (item.dateLabel || formatDate(item.date))
        );

        $("#modalExcerpt").text(
            item.excerpt || ""
        );

        $("#modalContent").text(
            item.content ||
            item.excerpt ||
            "Konten belum tersedia."
        );

        const validSource = safeUrl(item.sourceUrl);

        if (validSource) {

            $("#modalSource")
                .attr("href", validSource)
                .prop("hidden", false);

        } else {

            $("#modalSource")
                .removeAttr("href")
                .prop("hidden", true);
        }

        modal.classList.add("show");

        modal.setAttribute("aria-hidden", "false");

        document.body.style.overflow = "hidden";

        document.getElementById("modalClose").focus();
    }

    // =====================================================
    // 13. TUTUP DETAIL PUBLIKASI
    // =====================================================

    function closeDetail() {

        modal.classList.remove("show");

        modal.setAttribute("aria-hidden", "true");

        document.body.style.overflow = "";
    }

    document.getElementById("modalClose")
        .addEventListener("click", closeDetail);

    modal.addEventListener("click", function (event) {

        if (event.target === modal) {
            closeDetail();
        }
    });

    document.addEventListener("keydown", function (event) {

        if (event.key === "Escape") {
            closeDetail();
        }
    });

    // =====================================================
    // 14. AJAX UNTUK MENGAMBIL DATA JSON
    // =====================================================

    function loadData() {

        $("#dataStatus")
            .removeClass("error")
            .text("Sedang mengambil berita, artikel, dan pengumuman...");

        $.when(

            $.ajax({
                url: "data/news.json",
                method: "GET",
                dataType: "json"
            }),

            $.ajax({
                url: "data/articles.json",
                method: "GET",
                dataType: "json"
            }),

            $.ajax({
                url: "data/announcements.json",
                method: "GET",
                dataType: "json"
            })

        ).done(function (
            newsResult,
            articleResult,
            announcementResult
        ) {

            const news = newsResult[0];
            const articles = articleResult[0];
            const announcements = announcementResult[0];

            if (
                !Array.isArray(news) ||
                !Array.isArray(articles) ||
                !Array.isArray(announcements)
            ) {

                $("#dataStatus")
                    .addClass("error")
                    .text("Format salah satu file JSON tidak sesuai. Periksa isi ketiga file data.");

                return;
            }

            baseNews = news;
            baseArticles = articles;
            baseAnnouncements = announcements;

            renderAll();

            $("#dataStatus")
                .removeClass("error")
                .text(
                    "Data berhasil dimuat: " +
                    allNews.length + " berita, " +
                    allArticles.length + " artikel, dan " +
                    allAnnouncements.length + " pengumuman."
                );

        }).fail(function (xhr, status, error) {

            console.error("AJAX gagal:", status, error);

            $("#dataStatus")
                .addClass("error")
                .text(
                    "Data gagal dimuat. Periksa nama file JSON " +
                    "dan jalankan website melalui Live Server."
                );

            $("#newsGrid").html(
                '<p class="load-error">Berita belum dapat dimuat. Periksa data/news.json.</p>'
            );

            $("#articlesGrid").html(
                '<p class="load-error">Artikel belum dapat dimuat. Periksa data/articles.json.</p>'
            );

            $("#announcementList").html(
                '<p class="load-error">Pengumuman belum dapat dimuat. Periksa data/announcements.json.</p>'
            );
        });
    }

    // =====================================================
    // 15. FILTER KATEGORI
    // =====================================================

    document.getElementById("categoryFilters")
        .addEventListener("click", function (event) {

            const button = event.target.closest(".filter-button");

            if (!button) return;

            activeCategory = button.dataset.category;

            document.querySelectorAll(".filter-button")
                .forEach(function (item) {
                    item.classList.remove("active");
                });

            button.classList.add("active");

            renderNews();
        });

    // =====================================================
    // 16. KATEGORI INFORMASI
    // =====================================================

    document.getElementById("categoryGrid")
        .addEventListener("click", function (event) {

            const card = event.target.closest(".category-card");

            if (!card) return;

            const wanted = card.dataset.category;

            const filterButtons = Array.from(
                document.querySelectorAll(".filter-button")
            );

            const matchingButton = filterButtons.find(
                function (button) {
                    return button.dataset.category === wanted;
                }
            );

            if (matchingButton) {

                matchingButton.click();

                document.getElementById("berita")
                    .scrollIntoView({ behavior: "smooth" });

                showToast(
                    "Filter kategori " + wanted + " diterapkan."
                );
            }
        });

    // =====================================================
    // 17. PENCARIAN BERITA
    // =====================================================

    searchInput.addEventListener("input", renderNews);

    // =====================================================
    // 18. KLIK KARTU BERITA DAN ARTIKEL
    // =====================================================

    function handleCardOpen(event) {

        const card = event.target.closest(".publication-card");

        if (!card) return;

        openDetail(
            card.dataset.id,
            card.dataset.kind
        );
    }

    newsGrid.addEventListener("click", handleCardOpen);

    articlesGrid.addEventListener("click", handleCardOpen);

    // Dukungan keyboard Enter dan Space.
    function handleCardKeyboard(event) {

        if (
            event.key !== "Enter" &&
            event.key !== " "
        ) {
            return;
        }

        const card = event.target.closest(".publication-card");

        if (!card) return;

        event.preventDefault();

        openDetail(
            card.dataset.id,
            card.dataset.kind
        );
    }

    newsGrid.addEventListener("keydown", handleCardKeyboard);

    articlesGrid.addEventListener("keydown", handleCardKeyboard);

    // =====================================================
    // 19. DETAIL PENGUMUMAN
    // =====================================================

    announcementList.addEventListener("click", function (event) {

        // Link sumber tidak membuka modal.
        if (event.target.closest("[data-source-link]")) {
            return;
        }

        const card = event.target.closest(".announcement-card");

        if (!card) return;

        openDetail(card.dataset.id, "announcement");
    });

    // =====================================================
    // 20. FORM TAMBAH PUBLIKASI
    // =====================================================

    publicationForm.addEventListener("submit", function (event) {

        event.preventDefault();

        const author = document.getElementById("authorName").value.trim();

        const type = $("#publicationType").val();

        const category = $("#publicationCategory").val();

        const title = document.getElementById("publicationTitle").value.trim();

        const excerpt = document.getElementById("publicationExcerpt").value.trim();

        const content = document.getElementById("publicationContent").value.trim();

        const date = document.getElementById("publicationDate").value;

        const rawSource = document.getElementById("publicationSource").value.trim();

        // VALIDASI INPUT
        let message = "";

        if (
            !author ||
            !type ||
            !category ||
            !title ||
            !excerpt ||
            !content ||
            !date
        ) {

            message = "Semua kolom bertanda * wajib diisi.";

        } else if (title.length < 8) {

            message = "Judul minimal terdiri dari 8 karakter.";

        } else if (excerpt.length < 20) {

            message = "Ringkasan minimal terdiri dari 20 karakter.";

        } else if (content.length < 30) {

            message = "Isi lengkap minimal terdiri dari 30 karakter.";
        }

        let sourceUrl = "";

        if (!message && rawSource) {

            sourceUrl = safeUrl(rawSource);

            if (!sourceUrl) {

                message = "Link sumber harus menggunakan alamat HTTP atau HTTPS yang valid.";
            }
        }

        if (message) {

            $("#formFeedback")
                .text(message)
                .css("color", "#c94242");

            showToast("Periksa kembali formulir publikasi.");

            return;
        }

        // MEMBUAT DATA PUBLIKASI BARU
        const newPublication = {

            id: "custom-" + Date.now(),

            type: type,

            author: author,

            category: category,

            title: title,

            excerpt: excerpt,

            content: content,

            date: date,

            image: FALLBACK_IMAGE,

            sourceUrl: sourceUrl
        };

        const custom = loadCustomPublications();

        custom.unshift(newPublication);

        saveCustomPublications(custom);

        renderAll();

        // RESET FORMULIR
        publicationForm.reset();

        $("#publicationDate").val(getLocalDate());

        $("#formFeedback")
            .text("Publikasi berhasil ditambahkan.")
            .css("color", "#16834a");

        showToast("Publikasi berhasil ditambahkan!");
    });

    // =====================================================
    // 21. HAPUS PUBLIKASI
    // =====================================================

    $("#managedList").on("click", ".delete-button", function () {

        const id = String(
            $(this).attr("data-delete-id")
        );

        const updated = loadCustomPublications().filter(
            item => String(item.id) !== id
        );

        saveCustomPublications(updated);

        // Menghapus elemen DOM menggunakan jQuery.
        $(this).closest(".managed-item").remove();

        renderAll();

        showToast("Publikasi berhasil dihapus.");
    });

    // =====================================================
    // 22. EVENT DAN EFEK JQUERY
    // =====================================================

    $("#newsGrid, #articlesGrid")

        .on("mouseenter", ".publication-card", function () {

            $(this)
                .find(".publication-read")
                .text("Buka detail →");

        })

        .on("mouseleave", ".publication-card", function () {

            $(this)
                .find(".publication-read")
                .text("Baca selengkapnya →");

        });

    // =====================================================
    // 23. MENU RESPONSIF
    // =====================================================

    const menuToggle = document.getElementById("menuToggle");

    const mainNav = document.getElementById("mainNav");

    menuToggle.addEventListener("click", function () {

        const isOpen = mainNav.classList.toggle("active");

        menuToggle.setAttribute(
            "aria-expanded",
            String(isOpen)
        );
    });

    mainNav.addEventListener("click", function (event) {

        if (event.target.closest("a")) {

            mainNav.classList.remove("active");

            menuToggle.setAttribute("aria-expanded", "false");
        }
    });

    // =====================================================
    // 24. TANGGAL DAN TAHUN
    // =====================================================

    const now = new Date();

    $("#todayDate").text(
        now.toLocaleDateString("id-ID", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        })
    );

    $("#currentYear").text(now.getFullYear());

    $("#publicationDate").val(getLocalDate());

    // =====================================================
    // 25. MENJALANKAN APLIKASI
    // =====================================================

    loadData();

});
