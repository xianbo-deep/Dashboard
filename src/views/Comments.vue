<script setup>
import { computed, ref } from 'vue'
import { MessageSquare, MessagesSquare, Heart } from '@lucide/vue'
import { discussions } from '@/api/monitor'
import { resource } from '@/composables/resource'
import { num, link, shortDay, time } from '@/utils'
import State from '@/components/State.vue'
import Metric from '@/components/Metric.vue'
import Trend from '@/components/Trend.vue'
import UserAvatar from '@/components/UserAvatar.vue'
import Range from '@/components/Range.vue'
const days = ref(0),
  period = ref(7),
  limit = ref(10),
  type = ref('all')
const stats = resource((s) => discussions('metric', { days: days.value }, s), [days])
const trend = resource((s) => discussions('trend', { days: period.value }, s), [period])
const people = resource((s) => discussions('activeuser', { limit: 10 }, s))
const feed = resource((s) => discussions('feed', { limit: limit.value }, s), [limit])
const events = { comment: '发表了评论', reply: '回复了评论', reaction: '作出了回应' }
const emoji = {
  THUMBS_UP: '👍',
  THUMBS_DOWN: '👎',
  LAUGH: '😄',
  HOORAY: '🎉',
  CONFUSED: '😕',
  HEART: '❤️',
  ROCKET: '🚀',
  EYES: '👀',
}
const series = [
  ['totalComments', '评论'],
  ['totalReplies', '回复'],
  ['totalResponses', '回应'],
]
const chart = computed(() => series.filter(([key]) => type.value === 'all' || key === type.value))
</script>
<template>
  <div class="stack">
    <div class="row spread wrap">
      <h2>互动统计</h2>
      <Range v-model="days" :days="[0, 7, 30, 90]" />
    </div>
    <State :source="stats">
      <div class="metrics three">
        <Metric label="评论数" :value="stats.data?.total_comments" :icon="MessageSquare" />
        <Metric
          label="回复数"
          :value="stats.data?.total_replies"
          :icon="MessagesSquare"
          tone="var(--green)"
        />
        <Metric
          label="回应数"
          :value="stats.data?.total_reactions"
          :icon="Heart"
          tone="var(--red)"
        />
      </div>
    </State>
    <div class="split">
      <div class="stack">
        <section class="card">
          <div class="bar">
            <h2>互动趋势</h2>
            <div class="row filters">
              <select v-model="type" aria-label="互动类型">
                <option value="all">全部类型</option>
                <option v-for="[key, label] in series" :key="key" :value="key">
                  {{ label }}
                </option>
              </select>
              <Range v-model="period" :days="[7, 15, 30]" />
            </div>
          </div>
          <State :source="trend" :empty="!trend.data?.length">
            <Trend :data="trend.data" :series="chart" :height="240" />
          </State>
        </section>
        <section class="card">
          <div class="bar">
            <div class="row">
              <h2>最新动态</h2>
              <small>近 3 个月</small>
            </div>
            <select v-model="limit" aria-label="动态数量">
              <option v-for="n in [5, 10, 20]" :key="n" :value="n">最近 {{ n }} 条</option>
            </select>
          </div>
          <State :source="feed" :empty="!feed.data?.length">
            <article v-for="(item, i) in feed.data" :key="i" class="row">
              <UserAvatar :url="item.avatar" :name="item.name" />
              <div class="grow">
                <div class="row wrap">
                  <a
                    class="author truncate"
                    :title="item.name"
                    :href="link(item.url)"
                    target="_blank"
                    rel="noopener"
                  >
                    <b>{{ item.name }}</b>
                  </a>
                  <small>{{ events[item.event_type] || item.event_type }}</small>
                  <small>{{ shortDay(item.time) }} {{ time(item.time) }}</small>
                </div>
                <blockquote v-if="item.replyToName">
                  {{ item.replyToName }} · {{ item.replyToContent }}
                </blockquote>
                <p>
                  {{
                    item.event_type === 'reaction'
                      ? emoji[item.content] || item.content
                      : item.content
                  }}
                </p>
                <a
                  class="link truncate"
                  :title="item.path"
                  :href="link(item.path)"
                  target="_blank"
                  rel="noopener"
                >
                  {{ item.path }}
                </a>
              </div>
            </article>
          </State>
        </section>
      </div>
      <section class="card people">
        <div class="bar">
          <h2>活跃用户</h2>
          <small>互动次数</small>
        </div>
        <State :source="people" :empty="!people.data?.length">
          <a
            class="row user"
            v-for="person in people.data"
            :key="person.name"
            :href="link(person.URL || person.url)"
            target="_blank"
            rel="noopener"
          >
            <UserAvatar :url="person.avatar" :name="person.name" />
            <span class="grow truncate" :title="person.name">{{ person.name }}</span>
            <b>{{ num(person.totalFeeds) }}</b>
          </a>
        </State>
      </section>
    </div>
  </div>
</template>
<style scoped>
.people {
  align-self: start;
}
.user,
article {
  gap: 14px;
  padding: 14px 0;
  border-bottom: 1px solid var(--line);
}
.user:last-child,
article:last-child {
  border: none;
}
article {
  align-items: start;
}
article p {
  margin: 6px 0;
  white-space: pre-line;
  overflow-wrap: anywhere;
  color: var(--sub);
}
a:hover {
  color: var(--accent);
}
.truncate {
  display: block;
}
blockquote {
  border-left: 3px solid var(--accent);
  margin: 10px 0;
  padding: 7px 10px;
  background: var(--wash);
  overflow-wrap: anywhere;
  font-size: 13px;
  color: var(--muted);
}
.filters {
  min-width: 0;
}
.filters select {
  flex: 1 1 auto;
  height: 32px;
}
.filters :deep(.segments) {
  flex-shrink: 0;
}
.author {
  max-width: 100%;
}
@media (max-width: 480px) {
  .filters {
    width: 100%;
    gap: 6px;
  }
  .filters select {
    padding: 0 6px;
    font-size: 12px;
  }
  .filters :deep(.segments button) {
    padding-inline: 7px;
  }
}
</style>
