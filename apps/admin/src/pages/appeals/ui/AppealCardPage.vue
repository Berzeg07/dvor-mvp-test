<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import {
  APPEAL_CATEGORY_LABELS,
  APPEAL_STATUS_LABELS,
  type AppealDetail,
  type AppealEvent,
  type AppealStatus,
} from '@dvor/shared'
import { fetchAppeal, transitionAppeal } from '@/entities/appeal'
import { adminErrorText } from '@/shared/lib/admin-error-text'
import { UiSkeleton } from '@/shared/ui/skeleton'

const route = useRoute()
const detail = ref<AppealDetail | null>(null)
const loading = ref(true)
const saving = ref(false)
const errorMessage = ref('')
const nextStatus = ref<AppealStatus | null>(null)
const comment = ref('')

const eventTimeFormat = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})

function eventTime(value: string) {
  return eventTimeFormat.format(new Date(value))
}

function eventTone(event: AppealEvent) {
  if (event.type === 'created') return 'created'
  return event.toStatus ?? 'created'
}

const options = computed(() => {
  const current = detail.value?.appeal.status
  const next: AppealStatus[] =
    current === 'new' ? ['in_progress', 'rejected'] : current === 'in_progress' ? ['resolved', 'rejected'] : []
  return next.map((value) => ({ title: APPEAL_STATUS_LABELS[value], value }))
})

async function load() {
  loading.value = true
  errorMessage.value = ''
  try {
    detail.value = await fetchAppeal(String(route.params.id))
    nextStatus.value = options.value[0]?.value ?? null
  } catch (error) {
    errorMessage.value = adminErrorText(error instanceof Error ? error.message : '')
  } finally {
    loading.value = false
  }
}

async function save() {
  if (!nextStatus.value) return
  saving.value = true
  errorMessage.value = ''
  try {
    detail.value = await transitionAppeal(String(route.params.id), nextStatus.value, comment.value)
    comment.value = ''
    nextStatus.value = options.value[0]?.value ?? null
  } catch (error) {
    errorMessage.value = adminErrorText(error instanceof Error ? error.message : '')
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>

<template>
  <section>
    <UiSkeleton v-if="loading" height="8rem" />
    <v-alert v-else-if="errorMessage && !detail" type="error" density="compact">{{ errorMessage }}</v-alert>
    <article v-else-if="detail">
      <h1 class="admin-panel__page-title">{{ detail.appeal.title }}</h1>
      <p>
        {{ APPEAL_CATEGORY_LABELS[detail.appeal.category] }} ·
        {{ APPEAL_STATUS_LABELS[detail.appeal.status] }} · {{ detail.appeal.author.displayName }}
      </p>
      <p>{{ detail.appeal.body }}</p>
      <p>{{ detail.appeal.place }}</p>
      <v-form v-if="options.length" class="appeal-action" @submit.prevent="save">
        <v-select v-model="nextStatus" label="Новый статус" :items="options" />
        <v-textarea v-model="comment" label="Что произошло" rows="3" />
        <v-btn class="admin-panel__btn-primary" type="submit" :loading="saving">Сохранить</v-btn>
      </v-form>
      <v-alert v-if="errorMessage" type="error" density="compact">{{ errorMessage }}</v-alert>
      <section class="appeal-feed">
        <h2 class="appeal-feed__title">Лента</h2>
        <ol class="appeal-feed__list">
          <li
            v-for="event in detail.events"
            :key="event.id"
            class="appeal-feed__item"
            :class="`appeal-feed__item--${eventTone(event)}`"
          >
            <div class="appeal-feed__card">
              <div class="appeal-feed__meta">
                <span class="appeal-feed__actor">{{ event.actor.displayName }}</span>
                <time class="appeal-feed__time" :datetime="event.createdAt">{{ eventTime(event.createdAt) }}</time>
              </div>
              <p class="appeal-feed__action">
                <template v-if="event.type === 'created'">Создано обращение</template>
                <template v-else>
                  {{ event.fromStatus ? APPEAL_STATUS_LABELS[event.fromStatus] : '' }}
                  →
                  {{ event.toStatus ? APPEAL_STATUS_LABELS[event.toStatus] : '' }}
                </template>
              </p>
              <p v-if="event.comment" class="appeal-feed__comment">{{ event.comment }}</p>
            </div>
          </li>
        </ol>
      </section>
    </article>
  </section>
</template>

<style scoped lang="scss">
.appeal-action {
  max-width: to-rem(520);
  margin: to-rem(16) 0;
}

.appeal-feed {
  max-width: to-rem(640);
  margin-top: to-rem(8);

  &__title {
    margin: 0 0 to-rem(12);
    font-size: to-rem(16);
    font-weight: 600;
  }

  &__list {
    display: flex;
    flex-direction: column;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  &__item {
    position: relative;
    padding: 0 0 to-rem(12) to-rem(28);

    &::before {
      content: '';
      position: absolute;
      top: to-rem(18);
      bottom: 0;
      left: to-rem(7);
      width: 0;
      background: var(--admin-border);
    }

    &:last-child {
      padding-bottom: 0;

      &::before {
        display: none;
      }
    }

    &::after {
      content: '';
      position: absolute;
      top: to-rem(14);
      left: 0;
      width: to-rem(16);
      height: to-rem(16);
      border: 2px solid var(--admin-primary);
      border-radius: 50%;
      background: var(--admin-white);
    }

    &--in_progress::after {
      border-color: #dba617;
    }

    &--resolved::after {
      border-color: #00a32a;
    }

    &--rejected::after {
      border-color: #d63638;
    }

    &--cancelled::after {
      border-color: var(--admin-muted);
    }
  }

  &__card {
    padding: to-rem(12) to-rem(14);
    border: 1px solid var(--admin-border);
    border-radius: to-rem(4);
    background: var(--admin-white);
  }

  &__meta {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: to-rem(12);
  }

  &__actor {
    font-weight: 700;
  }

  &__time {
    color: var(--admin-muted);
    font-size: to-rem(12);
  }

  &__action {
    margin: to-rem(4) 0 0;
  }

  &__comment {
    margin: to-rem(8) 0 0;
    padding: to-rem(8) to-rem(10);
    border-left: 3px solid var(--admin-primary);
    background: #f6f7f7;
  }
}
</style>
