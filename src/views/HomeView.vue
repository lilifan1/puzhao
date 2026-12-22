<template>
  <div>
    <!-- 搜索栏 -->
    <div class="search-bar">
  <input 
    v-model="keyword" 
    @keyup.enter="goFullSearch" 
    @input="onSearchInput"
    @focus="onSearchFocus"
    placeholder="🔍 关键词空格隔开"
    class="search-input"
    ref="searchInput"
    autocomplete="off"
  />
  <router-link 
  :to="`/fullsearch?q=${encodeURIComponent(keyword)}`" 
  class="full-search-link"
>
  📚全文
</router-link>
<button @click="doSearch" class="search-btn">🔍题目</button>
  <button v-if="searchResults.length > 0 || keyword" @click="clearSearch" class="clear-btn">× 清除</button>
</div>
    
    <!-- ===== 搜索建议下拉 ===== -->
    <div v-if="suggestions.length > 0" class="suggestions">
      <div v-if="isKeywordSuggestion" class="suggestion-tags">
        <span 
          v-for="item in suggestions" 
          :key="item"
          @click="selectSuggestion(item)"
          class="suggestion-tag"
        >
          {{ item }}
        </span>
      </div>
      <div v-else>
        <div 
          v-for="item in suggestions" 
          :key="item"
          @click="selectSuggestion(item)"
          class="suggestion-item"
        >
          <span class="suggestion-title">🕐 {{ item }}</span>
        </div>
      </div>
    </div>
    <!-- ===== 搜索建议结束 ===== -->
    
    <!-- 搜索结果 -->
    <div v-if="searchResults.length > 0" class="search-results">
      <h2>📋 搜索结果（{{ totalResults }} 条，第 {{ currentPage }} / {{ totalPages }} 页）</h2>
      <ul>
        <li v-for="post in searchResults" :key="post.tid">
  <router-link
  :to="`/post/${post.tid}?from=search&keyword=${encodeURIComponent(keyword)}&page=${currentPage}`"
  @click="saveSearchScroll"
>
  <span v-html="highlightKeyword(post.subject)"></span>
</router-link>
  <span class="author"> - {{ post.author }}</span>
  <span class="meta">{{ formatTime(post.dateline) }}</span>
</li>
</ul>
      
      <!-- 分页 -->
      <div v-if="totalPages > 1" class="pagination">
        <button @click="goToPage(currentPage - 1)" :disabled="currentPage <= 1">上一页</button>
        <span class="page-info">{{ currentPage }} / {{ totalPages }}</span>
        <button @click="goToPage(currentPage + 1)" :disabled="currentPage >= totalPages">下一页</button>
      </div>
    </div>
    
    <!-- 手风琴菜单 -->
    <AccordionMenu v-else />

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
import { ref, onMounted, nextTick, watch, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AccordionMenu from '../components/AccordionMenu.vue'

const route = useRoute()
const router = useRouter()
const keyword = ref('')
const searchResults = ref([])
const searchInput = ref(null)
const currentPage = ref(1)
const totalPages = ref(0)
const totalResults = ref(0)

const saveSearchScroll = () => {
  sessionStorage.setItem('searchScrollY', String(window.scrollY))
}

const restoreSearchScroll = () => {
  const savedY = sessionStorage.getItem('searchScrollY')
  if (!savedY) return
  setTimeout(() => {
    window.scrollTo({ top: parseInt(savedY) || 0, behavior: 'auto' })
    sessionStorage.removeItem('searchScrollY')
  }, 300)
}

const showBackToTop = ref(false)

const handleScroll = () => {
  showBackToTop.value = window.scrollY > 400
}

const scrollToTop = () => {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

// ===== 搜索建议 =====
const suggestions = ref([])
const suggestionTimer = ref(null)
const isKeywordSuggestion = ref(false)

// ===== 预置热门关键词（15个） =====
const hotKeywords = [
  '放生', '小房子', '经文', '功课', '许愿', 
  '佛台', '礼佛', '忏悔', '念经',
  '吃素', '戒杀', '度人', '共修', '法会',
  '梦到', '看图腾', '自修', '组合', '超度'
]

const API_BASE = 'https://www.dadaozjzhitojian.cloud/sina/ff/safe_api.php'

const formatTime = (timestamp) => {
  const date = new Date(timestamp * 1000)
  return date.toLocaleDateString() + ' ' + date.toLocaleTimeString()
}

const highlightKeyword = (text) => {
  const kw = keyword.value.trim()
  if (!kw) return text
  const words = kw.split(/\s+/).filter(Boolean)
  let result = text
  words.forEach(w => {
    const safeW = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const reg = new RegExp(safeW, 'gi')
    result = result.replace(reg, match => `<mark style="background:#ffe58a;color:#7a5d2e;padding:0 2px;border-radius:2px;">${match}</mark>`)
  })
  return result
}

// ===== 输入时触发搜索建议 =====
const onSearchInput = () => {
  const kw = keyword.value.trim()
  if (!kw) {
    suggestions.value = []
    return
  }
  isKeywordSuggestion.value = false
  clearTimeout(suggestionTimer.value)
  suggestionTimer.value = setTimeout(() => {
    const history = JSON.parse(localStorage.getItem('searchHistory') || '[]')
    const matchedHistory = history.filter(item => item.includes(kw))
    const matchedHot = hotKeywords.filter(item => item.includes(kw))
    const allMatched = [...matchedHistory, ...matchedHot]
    const unique = allMatched.filter((item, index) => allMatched.indexOf(item) === index)
    suggestions.value = unique.slice(0, 6)
  }, 200)
}

// ===== 输入框获得焦点时，显示热门关键词（标签模式） =====
const onSearchFocus = () => {
  if (keyword.value.trim()) {
    onSearchInput()
    return
  }
  isKeywordSuggestion.value = true
  suggestions.value = hotKeywords.slice(0, 19) 
}

const selectSuggestion = (item) => {
  keyword.value = item
  suggestions.value = []
  doSearch()
}

const goFullSearch = () => {
  const kw = keyword.value.trim()
  if (!kw) return
  router.push(`/fullsearch?q=${encodeURIComponent(kw)}`)
}

const doSearch = async (saveHistory = true) => {
  suggestions.value = []
  const kw = keyword.value.trim()
  if (!kw) {
    searchResults.value = []
    router.replace('/')
    return
  }
  
  // 👇 只有 saveHistory 为 true 时才存历史
  if (saveHistory) {
    let history = JSON.parse(localStorage.getItem('searchHistory') || '[]')
    history = history.filter(item => item !== kw)
    history.unshift(kw)
    if (history.length > 20) history = history.slice(0, 20)
    localStorage.setItem('searchHistory', JSON.stringify(history))
  }
  
  try {
    const res = await fetch(`${API_BASE}?action=search&keyword=${encodeURIComponent(kw)}&page=${currentPage.value}`)
    const data = await res.json()
    if (data.code === 0) {
      // ===== 按浏览量降序排列 =====
      const sortedData = (data.data || []).sort((a, b) => (b.views || 0) - (a.views || 0))
      searchResults.value = sortedData
      totalResults.value = data.total || 0
      totalPages.value = data.total_pages || 0
      router.replace(`/?from=search&keyword=${encodeURIComponent(kw)}&page=${currentPage.value}`)
    } else {
      searchResults.value = []
    }
    } catch (error) {
    console.error('搜索失败:', error)
    searchResults.value = []
  } finally {
    restoreSearchScroll()
  }
}

const goToPage = (page) => {
  if (page < 1 || page > totalPages.value) return
  currentPage.value = page
  doSearch(false)   // 翻页不写历史
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const saveSearchState = () => {
  sessionStorage.setItem('searchKeyword', keyword.value)
  sessionStorage.setItem('searchResults', JSON.stringify(searchResults.value))
  sessionStorage.setItem('currentPage', String(currentPage.value))
  // 👇 新增这一行
  sessionStorage.setItem('totalPages', String(totalPages.value))
}

const clearSearch = () => {
  keyword.value = ''
  searchResults.value = []
  suggestions.value = []
  currentPage.value = 1
  totalPages.value = 0
  totalResults.value = 0
  sessionStorage.removeItem('searchKeyword')
  sessionStorage.removeItem('searchResults')
  sessionStorage.removeItem('currentPage')
  // 👇 新增
  sessionStorage.removeItem('totalPages')
  router.replace('/')
}

const restoreSearchState = () => {
  const savedKeyword = sessionStorage.getItem('searchKeyword')
  const savedResults = sessionStorage.getItem('searchResults')
  const savedPage = sessionStorage.getItem('currentPage')
  // 👇 新增这一行：读取 totalPages
  const savedTotalPages = sessionStorage.getItem('totalPages')
  
  if (route.query.from === 'search') {
    if (savedKeyword) keyword.value = savedKeyword
    if (savedPage) currentPage.value = parseInt(savedPage) || 1
    // 👇 新增这一行：恢复 totalPages
    if (savedTotalPages) totalPages.value = parseInt(savedTotalPages) || 0
    if (savedResults) {
      try {
        searchResults.value = JSON.parse(savedResults)
      } catch (e) {}
    }
    nextTick(() => {
      if (searchInput.value) searchInput.value.focus()
    })
  } else {
    if (!route.query.keyword) {
      sessionStorage.removeItem('searchKeyword')
      sessionStorage.removeItem('searchResults')
      sessionStorage.removeItem('currentPage')
      // 👇 顺手加上这行，清除时也清掉 totalPages
      sessionStorage.removeItem('totalPages')
    }
  }
}

onMounted(() => {
  const urlKeyword = route.query.keyword
  if (urlKeyword) {
    try {
      keyword.value = decodeURIComponent(urlKeyword)
    } catch {
      keyword.value = urlKeyword
    }
    currentPage.value = parseInt(route.query.page) || 1
    doSearch()
    sessionStorage.removeItem('accordion_open_item')
  } else {
    restoreSearchState()
  }

  window.addEventListener('scroll', handleScroll)
})

// 👇 加在这里
watch(
  () => [route.query.keyword, route.query.page],
  ([kw, p]) => {
    if (!kw) return
    const newPage = parseInt(p) || 1
    if (kw === keyword.value && newPage === currentPage.value) return
    keyword.value = kw
    currentPage.value = newPage
    doSearch(false)
  }
)

onBeforeUnmount(() => {
  window.removeEventListener('scroll', handleScroll)
})
</script>

<style scoped>
.search-bar {
  display: flex;
  gap: 10px;
  margin: 20px auto;
  padding: 0 20px;
  max-width: 1000px;
  justify-content: center;
  align-items: center;
  flex-wrap: wrap;
}
.search-input {
  flex: 1;
  min-width: 260px;
  max-width: 640px;
  padding: 10px 16px;
  border: 2px solid #e6c88a;
  border-radius: 8px;
  font-size: 16px;
  background: #fffcf0;
  outline: none;
  transition: border-color 0.3s, box-shadow 0.3s;
  color: #4a3a25;
}
.search-input::placeholder {
  color: #b8950a;
}
.search-input:focus {
  border-color: #f1c40f;
  box-shadow: 0 0 8px rgba(241, 196, 15, 0.3);
}
.search-btn,
.full-search-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 10px 24px;
  font-size: 16px;
  font-weight: 500;
  border-radius: 8px;
  border: 1px solid #e6c88a;
  text-decoration: none;
  white-space: nowrap;
  transition: all 0.3s ease;
  box-sizing: border-box;
  height: 44px;
  line-height: 1;
}

.search-btn {
  background: linear-gradient(145deg, #f7e8b0, #edcfa0);
  color: #7a5d2e;
  cursor: pointer;
}

.full-search-link {
  background: #e8d5a0;
  color: #7a5d2e;
}

.search-btn:hover,
.full-search-link:hover {
  background: linear-gradient(145deg, #f1c40f, #d4ac0d);
  color: #fff;
  transform: translateY(-1px);
  box-shadow: 0 3px 8px rgba(180, 130, 30, 0.25);
}

.clear-btn {
  padding: 10px 16px;
  background: #e8d5a0;
  color: #7a5d2e;
  border: 1px solid #e6c88a;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
}
.clear-btn {
  padding: 10px 16px;
  background: #e8d5a0;
  color: #7a5d2e;
  border: 1px solid #e6c88a;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
}
.clear-btn:hover {
  background: #d4ac0d;
  color: #fff;
}

/* ===== 搜索建议下拉 ===== */
.suggestions {
  max-width: 800px;
  margin: -8px auto 0 auto;
  padding: 12px 20px;
  background: #fffcf0;
  border: 1px solid #e6c88a;
  border-top: none;
  border-radius: 0 0 8px 8px;
  box-shadow: 0 4px 12px rgba(180, 130, 30, 0.15);
  position: relative;
  z-index: 10;
}

/* ===== 关键词标签模式 ===== */
.suggestion-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: center;
}
.suggestion-tag {
  display: inline-block;
  padding: 4px 14px;
  background: #f7e8b0;
  color: #7a5d2e;
  border: 1px solid #e6c88a;
  border-radius: 20px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
}
.suggestion-tag:hover {
  background: #f1c40f;
  color: #fff;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(180, 130, 30, 0.25);
}

/* ===== 搜索历史列表模式 ===== */
.suggestion-item {
  padding: 8px 16px;
  cursor: pointer;
  border-bottom: 1px solid #f5ecce;
  transition: background 0.2s;
}
.suggestion-item:hover {
  background: rgba(241, 196, 15, 0.15);
}
.suggestion-item:last-child {
  border-bottom: none;
}
.suggestion-title {
  color: #4a3a25;
  font-weight: 500;
}

.search-results {
  max-width: 800px;
  margin: 0 auto;
  padding: 0 20px 20px;
}
.search-results h2 {
  color: #7a5d2e;
  border-bottom: 2px solid #f1c40f;
  padding-bottom: 10px;
}
.search-results ul {
  list-style: none;
  padding: 0;
}
.search-results li {
  padding: 12px 15px;
  background: #fdf6e0;
  margin-bottom: 8px;
  border-radius: 6px;
  border: 1px solid #f0e0b8;
  transition: 0.2s;
}
.search-results li:hover {
  box-shadow: 0 2px 8px rgba(180, 130, 30, 0.15);
  border-color: #e6c88a;
}
.search-results a {
  text-decoration: none;
  color: #1f5f99;
  font-weight: 700;
  font-size: 18px;
  line-height: 1.5;
}
.search-results a:hover {
  color: #0f4c81;
  text-decoration: underline;
}
.search-results .author {
  color: #a07d4a;
  font-size: 14px;
}
.search-results .meta {
  color: #b8950a;
  font-size: 12px;
}
.search-results .views {
  color: #b8950a;
  font-size: 12px;
  margin-left: 10px;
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
  transition: all 0.3s ease;
}
.pagination button:hover:not(:disabled) {
  background: linear-gradient(145deg, #f1c40f, #d4ac0d);
  color: #fff;
  transform: translateY(-1px);
  box-shadow: 0 3px 8px rgba(180, 130, 30, 0.25);
}
.pagination button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
  transform: none !important;
}
.pagination .page-info {
  font-size: 14px;
  color: #7a5d2e;
}

:deep(mark) {
  background: #ffe58a;
  color: #7a5d2e;
  font-style: normal;
  padding: 0 2px;
  border-radius: 2px;
}

@media (max-width: 600px) {
  .suggestion-tag {
    font-size: 12px;
    padding: 3px 10px;
  }
  .suggestions {
    padding: 10px 14px;
  }

  .search-bar {
    padding: 0 10px;
    gap: 6px;
  }
  .search-input {
    min-width: 0;
    flex: 1 1 100%;
  }

  .search-btn,
  .full-search-link {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 8px 16px !important;
    font-size: 14px !important;
    height: 40px !important;
    line-height: 1 !important;
    width: 96px;          /* 👈 关键：强制相同宽度 */
    min-width: 96px;
    box-sizing: border-box;
  }
}
</style>