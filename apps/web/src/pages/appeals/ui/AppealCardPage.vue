<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import {
  APPEAL_CATEGORY_LABELS,
  APPEAL_STATUS_LABELS,
  type AppealDetail,
  type AppealEvent,
  type AppealStatus,
} from '@dvor/shared'
import { fetchAppeal, transitionAppeal } from '@/entities/appeal'
import { residentErrorText } from '@/shared/lib/resident-error-text'
import { UiButton } from '@/shared/ui/button'
import { UiSkeleton } from '@/shared/ui/skeleton'
import { ResidentLayout } from '@/widgets/resident-layout'

const route = useRoute()
const detail = ref<AppealDetail | null>(null)
const loading = ref(true)
const saving = ref(false)
const errorMessage = ref('')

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

function statusText(status: AppealStatus | null) {
  return status ? APPEAL_STATUS_LABELS[status] : ''
}

async function load() {
  loading.value = true
  errorMessage.value = ''
  try {
    detail.value = await fetchAppeal(String(route.params.id))
  } catch (error) {
    errorMessage.value = residentErrorText(error instanceof Error ? error.message : '')
  } finally {
    loading.value = false
  }
}

async function cancel() {
  saving.value = true
  errorMessage.value = ''
  try {
    detail.value = await transitionAppeal(String(route.params.id), 'cancelled')
  } catch (error) {
    errorMessage.value = residentErrorText(error instanceof Error ? error.message : '')
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>

<template>
  <ResidentLayout>
    <UiSkeleton v-if="loading" height="8rem" />
    <v-alert v-else-if="errorMessage && !detail" type="error" density="compact">{{ errorMessage }}</v-alert>
    <article v-else-if="detail" class="appeal-card">
      <header class="appeal-card__head">
        <h1>{{ detail.appeal.title }}</h1>
        <p class="appeal-card__meta">
          <span>{{ APPEAL_CATEGORY_LABELS[detail.appeal.category] }}</span>
          <span class="appeal-card__status" :class="`appeal-card__status--${detail.appeal.status}`">
            {{ APPEAL_STATUS_LABELS[detail.appeal.status] }}
          </span>
        </p>
      </header>
      <p class="appeal-card__body">{{ detail.appeal.body }}</p>
      <p class="appeal-card__place">
        <span>Номер дома и квартиры</span>
        {{ detail.appeal.place }}
      </p>
      <UiButton v-if="detail.appeal.status === 'new'" :loading="saving" @click="cancel">Отменить</UiButton>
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
                  {{ statusText(event.fromStatus) }} → {{ statusText(event.toStatus) }}
                </template>
              </p>
              <p v-if="event.comment" class="appeal-feed__comment">{{ event.comment }}</p>
            </div>
          </li>
        </ol>
      </section>
    </article>
  </ResidentLayout>
</template>

<style scoped lang="scss">
.appeal-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: to-rem(16);

  &__head,
  &__body,
  &__place,
  .appeal-feed {
    width: 100%;
  }

  h1 {
    margin: 0;
    font-size: to-rem(28);
    font-weight: 500;
    line-height: 1.25;
  }

  &__meta {
    display: flex;
    align-items: center;
    gap: to-rem(8);
    margin: to-rem(8) 0 0;
    color: $color-muted;
  }

  &__status {
    padding: to-rem(2) to-rem(8);
    border-radius: to-rem(999);
    font-size: to-rem(13);

    &--new {
      color: $color-accent;
      background: rgba(91, 141, 239, 0.16);
    }

    &--in_progress {
      color: #f0c14a;
      background: rgba(219, 166, 23, 0.16);
    }

    &--resolved {
      color: #6dce7a;
      background: rgba(0, 163, 42, 0.18);
    }

    &--rejected {
      color: #ef6b73;
      background: rgba(239, 107, 115, 0.16);
    }

    &--cancelled {
      color: $color-muted;
      background: rgba(154, 160, 166, 0.16);
    }
  }

  &__body {
    margin: 0;
    padding: to-rem(14) to-rem(16);
    border: 1px solid $color-border;
    border-radius: to-rem(8);
    background: $color-surface;
    line-height: 1.5;
  }

  &__place {
    display: flex;
    flex-direction: column;
    gap: to-rem(2);
    margin: 0;

    span {
      color: $color-muted;
      font-size: to-rem(12);
    }
  }
}

.appeal-feed {
  &__title {
    margin: to-rem(8) 0 to-rem(12);
    font-size: to-rem(18);
    font-weight: 500;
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
      left: to-rem(6);
      width: 2px;
      background: $color-border;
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
      width: to-rem(14);
      height: to-rem(14);
      border: 2px solid $color-accent;
      border-radius: 50%;
      background: $color-bg;
    }

    &--in_progress::after {
      border-color: #f0c14a;
    }

    &--resolved::after {
      border-color: #6dce7a;
    }

    &--rejected::after {
      border-color: #ef6b73;
    }

    &--cancelled::after {
      border-color: $color-muted;
    }
  }

  &__card {
    padding: to-rem(12) to-rem(14);
    border: 1px solid $color-border;
    border-radius: to-rem(8);
    background: $color-surface;
  }

  &__meta {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: to-rem(12);
  }

  &__actor {
    font-weight: 600;
  }

  &__time {
    color: $color-muted;
    font-size: to-rem(12);
  }

  &__action {
    margin: to-rem(4) 0 0;
  }

  &__comment {
    margin: to-rem(8) 0 0;
    padding: to-rem(8) to-rem(10);
    border-left: 3px solid $color-accent;
    background: rgba(91, 141, 239, 0.08);
  }
}
</style>
