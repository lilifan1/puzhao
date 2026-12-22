<template>
  <div class="full-search-container">
    <div class="nav-bar">
      <button @click="goHome" class="home-btn">🏠 首页</button>
      <input
        v-model="keyword"
        @keyup.enter="doSearch"
        class="search-input"
        placeholder="全文搜索关键词"
      />
      <button @click="doSearch" class="search-btn">搜索</button>
      <button @click="goBack" class="back-btn">← 返回</button>
    </div>

    <div v-if="loading" class="loading">⏳ 搜索中...</div>

    <div v-else class="results">
      <h2 v-if="total > 0">
        📚 全文搜索结果（{{ total }} 条，第 {{ page }} / {{ totalPages }} 页）
      </h2>
      <div v-else-if="keyword" class="empty">未找到相关结果</div>

      <ul v-if="results.length > 0">
        <li v-for="item in results" :key="item.tid">
          <router-link
  :to="{
    path: `/post/${item.tid}`,
    query: { keyword: keyword, from: 'fullsearch' }
  }"
  @click="saveScroll"
>
  <span v-html="item.subject"></span>
</router-link>
          <div class="snippet" v-html="item.message"></div>
          <span class="meta">
            {{ item.author }} · {{ formatTime(item.dateline) }}
          </span>
        </li>
      </ul>

      <div v-if="totalPages > 1" class="pagination">
        <button @click="goPage(page - 1)" :disabled="page <= 1">上一页</button>
        <span class="page-info">{{ page }} / {{ totalPages }}</span>
        <button @click="goPage(page + 1)" :disabled="page >= totalPages">下一页</button>
      </div>
    </div>

    <button
      v-show="showBackToTop"
      @click="scrollToTop"
      class="back-to-top"
      title="返回顶部"
    >
      ↑
    </button>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

const keyword = ref(route.query.q || '')
const page = ref(parseInt(route.query.page) || 1)
const limit = 50
const results = ref([])
const total = ref(0)
const totalPages = ref(0)
const loading = ref(false)
const showBackToTop = ref(false)

const handleScroll = () => {
  showBackToTop.value = window.scrollY > 400
}

const scrollToTop = () => {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const saveScroll = () => {
  sessionStorage.setItem('fullSearchScrollY', String(window.scrollY))
}

const API_BASE = 'https://www.dadaozjzhitojian.cloud/sina/ff/safe_api.php'

const formatTime = (timestamp) => {
  const date = new Date(Number(timestamp) * 1000)
  return date.toLocaleDateString() + ' ' + date.toLocaleTimeString()
}

const doSearch = async () => {
  const q = keyword.value.trim()
  if (!q) return

  loading.value = true
  try {
    const res = await fetch(
      `${API_BASE}?action=fullsearch&q=${encodeURIComponent(q)}&page=${page.value}&limit=${limit}`
    )
    const data = await res.json()
    if (data.code === 0) {
      results.value = data.data || []
      total.value = data.total || 0
      totalPages.value = data.total_pages || 0
      sessionStorage.setItem('fullSearchKeyword', q)
      router.replace(
        `/fullsearch?q=${encodeURIComponent(q)}&page=${page.value}`
      )
    } else {
      results.value = []
      total.value = 0
      totalPages.value = 0
    }
  } catch (e) {
    console.error('全文搜索失败:', e)
    results.value = []
  } finally {
    loading.value = false
    restoreFullSearchScroll()
  }
}

const goPage = (p) => {
  if (p < 1 || p > totalPages.value) return
  page.value = p
  doSearch()
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const goHome = () => {
  sessionStorage.removeItem('fullSearchKeyword')
  router.push('/')
}

const goBack = () => {
  router.back()
}

const restoreFullSearchScroll = (tryCount = 0) => {
  const savedY = sessionStorage.getItem('fullSearchScrollY')
  if (!savedY) return

  const y = parseInt(savedY) || 0
  window.scrollTo({ top: y, behavior: 'auto' })

  if (Math.abs(window.scrollY - y) > 10 && tryCount < 10) {
    setTimeout(() => restoreFullSearchScroll(tryCount + 1), 200)
  } else {
    sessionStorage.removeItem('fullSearchScrollY')
  }
}

onMounted(() => {
  if ('scrollRestoration' in history) {
  history.scrollRestoration = 'manual'
}

  const savedKeyword = sessionStorage.getItem('fullSearchKeyword')
  if (route.query.q) {
    keyword.value = route.query.q
    page.value = parseInt(route.query.page) || 1
    doSearch()
  } else if (savedKeyword) {
    keyword.value = savedKeyword
    router.replace(`/fullsearch?q=${encodeURIComponent(savedKeyword)}`)
    doSearch()
  }

  window.addEventListener('scroll', handleScroll)

  // 👇 恢复滚动位置
  restoreFullSearchScroll()
})

watch(
  () => [route.query.q, route.query.page],
  ([newQ, newPage]) => {
    if (!newQ) return
    const p = parseInt(newPage) || 1
    if (newQ === keyword.value && p === page.value) return
    keyword.value = newQ
    page.value = p
    doSearch()
  }
)
onBeforeUnmount(() => {
  window.removeEventListener('scroll', handleScroll)
})
</script>

<style scoped>
.full-search-container {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
  background: #fef9e7;
  min-height: 100vh;
}

.nav-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 20px;
}

.home-btn,
.back-btn,
.search-btn {
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  border: 1px solid #e6c88a;
}

.home-btn {
  background: #f1c40f;
  color: #fff;
  border-color: #d4ac0d;
}
.home-btn:hover {
  background: #d4ac0d;
}

.back-btn {
  background: #f7e8b0;
  color: #7a5d2e;
}
.back-btn:hover {
  background: #edcfa0;
}

.search-btn {
  background: #f7e8b0;
  color: #7a5d2e;
}
.search-btn:hover {
  background: #f1c40f;
  color: #fff;
}

.search-input {
  flex: 1;
  min-width: 180px;
  padding: 8px 12px;
  border: 2px solid #e6c88a;
  border-radius: 8px;
  font-size: 15px;
  background: #fffcf0;
  color: #4a3a25;
  outline: none;
}
.search-input:focus {
  border-color: #f1c40f;
}

.loading {
  padding: 30px 0;
  text-align: center;
  color: #7a5d2e;
}

.results h2 {
  color: #7a5d2e;
  border-bottom: 2px solid #f1c40f;
  padding-bottom: 10px;
  margin-bottom: 15px;
}

.results ul {
  list-style: none;
  padding: 0;
}

.results li {
  padding: 14px 16px;
  background: #fdf6e0;
  margin-bottom: 10px;
  border-radius: 8px;
  border: 1px solid #f0e0b8;
}

.results li:hover {
  box-shadow: 0 2px 8px rgba(180, 130, 30, 0.15);
  border-color: #e6c88a;
}

.results a {
  text-decoration: none;
  color: #1f5f99;   
  font-weight: 700;
  font-size: 19px;  
  line-height: 1.5;
}
.results a:hover {
  color: #0f4c81;
  text-decoration: underline;
}

.results a:hover {
  color: #b8860b;
}

.snippet {
  margin-top: 8px;
  font-size: 15px;
  color: #5a4a35;
  line-height: 1.7;
  overflow-wrap: break-word;
}

.meta {
  display: block;
  margin-top: 6px;
  color: #a07d4a;
  font-size: 13px;
}

.empty {
  text-align: center;
  color: #999;
  padding: 40px 0;
}

.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 15px;
  margin-top: 20px;
  padding: 15px 0;
  border-top: 1px solid #f0e0b8;
}

.pagination button {
  padding: 8px 20px;
  background: linear-gradient(145deg, #f7e8b0, #edcfa0);
  color: #7a5d2e;
  border: 1px solid #e6c88a;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
}

.pagination button:hover:not(:disabled) {
  background: linear-gradient(145deg, #f1c40f, #d4ac0d);
  color: #fff;
}

.pagination button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.page-info {
  font-size: 14px;
  color: #7a5d2e;
}

:deep(em) {
  background: #ffe58a;
  color: #7a5d2e;
  font-style: normal;
  padding: 0 2px;
  border-radius: 2px;
}

.back-to-top {
  position: fixed;
  bottom: 30px;
  right: 20px;
  width: 48px;
  height: 48px;
  background: #f7e8b0;
  color: #7a5d2e;
  border: 1px solid #e6c88a;
  border-radius: 50%;
  font-size: 24px;
  cursor: pointer;
  box-shadow: 0 2px 12px rgba(180, 130, 30, 0.2);
  transition: all 0.3s ease;
  z-index: 999;
  display: flex;
  align-items: center;
  justify-content: center;
}
.back-to-top:hover {
  background: #f1c40f;
  color: #fff;
  transform: translateY(-3px);
}

@media (max-width: 600px) {
  .back-to-top {
    bottom: 20px;
    right: 15px;
    width: 42px;
    height: 42px;
    font-size: 20px;
  }
}
</style>