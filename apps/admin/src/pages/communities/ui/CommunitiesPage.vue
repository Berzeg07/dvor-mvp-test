<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import type { Community } from '@dvor/shared'
import { createCommunity, fetchCommunities, rotateInvite } from '@/entities/community'
import { useStaffStore } from '@/entities/staff'
import { adminErrorText } from '@/shared/lib/admin-error-text'

const router = useRouter()
const staff = useStaffStore()
const items = ref<Community[]>([])
const loading = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
const dialog = ref(false)
const saving = ref(false)
const name = ref('')
const address = ref('')

const canManage = computed(() =>
  staff.profile?.sections.some((grant) => grant.section === 'communities' && grant.access === 'full'),
)

const headers = [
  { title: 'Сообщество', key: 'name' },
  { title: 'Адрес', key: 'address' },
  { title: 'Управляющий', key: 'manager' },
  { title: 'Ссылка для жителя', key: 'invite', sortable: false },
  { title: '', key: 'actions', sortable: false, width: 160 },
]

async function load() {
  loading.value = true
  errorMessage.value = ''
  try {
    const response = await fetchCommunities()
    items.value = response.items
  } catch (error) {
    errorMessage.value = adminErrorText(error instanceof Error ? error.message : '')
  } finally {
    loading.value = false
  }
}

onMounted(load)

function openCreate() {
  name.value = ''
  address.value = ''
  dialog.value = true
}

async function save() {
  saving.value = true
  errorMessage.value = ''
  try {
    await createCommunity({ name: name.value, address: address.value })
    dialog.value = false
    successMessage.value = 'Сообщество создано. Скопируйте ссылку и отправьте её жителям'
    await load()
  } catch (error) {
    errorMessage.value = adminErrorText(error instanceof Error ? error.message : '')
  } finally {
    saving.value = false
  }
}

async function renew(community: Community) {
  errorMessage.value = ''
  try {
    await rotateInvite(community.id)
    successMessage.value = 'Старая ссылка больше не действует'
    await load()
  } catch (error) {
    errorMessage.value = adminErrorText(error instanceof Error ? error.message : '')
  }
}

function openRow(_event: Event, row: { item: Community }) {
  void router.push(`/communities/${row.item.id}`)
}

async function copy(url: string) {
  try {
    await navigator.clipboard.writeText(url)
    successMessage.value = 'Ссылка скопирована'
  } catch {
    errorMessage.value = 'Не удалось скопировать ссылку'
  }
}
</script>

<template>
  <section class="communities-page">
    <header class="communities-page__head">
      <div>
        <h1 class="admin-panel__page-title">Сообщества</h1>
        <p class="communities-page__hint">
          Управляющий создаёт дом и отправляет жителям ссылку приглашения.
        </p>
      </div>
      <v-btn v-if="canManage" class="admin-panel__btn-primary" prepend-icon="mdi-plus" @click="openCreate">
        Создать сообщество
      </v-btn>
    </header>

    <v-alert v-if="errorMessage" type="error" variant="tonal" closable @click:close="errorMessage = ''">
      {{ errorMessage }}
    </v-alert>
    <v-alert
      v-if="successMessage"
      type="success"
      variant="tonal"
      closable
      @click:close="successMessage = ''"
    >
      {{ successMessage }}
    </v-alert>

    <v-card class="admin-panel__card" flat>
      <v-data-table
        :headers="headers"
        :items="items"
        :loading="loading"
        item-value="id"
        hover
        class="communities-page__table"
        @click:row="openRow"
      >
        <template #[`item.name`]="{ item }">
          <RouterLink class="admin-panel__link" :to="`/communities/${item.id}`">{{ item.name }}</RouterLink>
        </template>
        <template #[`item.manager`]="{ item }">{{ item.manager.displayName }}</template>
        <template #[`item.invite`]="{ item }">
          <div v-if="item.invite" class="communities-page__invite" @click.stop>
            <span class="admin-panel__link" :title="item.invite.url">{{ item.invite.code }}</span>
            <v-btn
              icon="mdi-content-copy"
              variant="text"
              size="small"
              aria-label="Скопировать ссылку приглашения"
              title="Скопировать"
              @click="copy(item.invite.url)"
            />
          </div>
          <span v-else>Ссылка не действует</span>
        </template>
        <template #[`item.actions`]="{ item }">
          <v-btn v-if="canManage" variant="text" size="small" @click.stop="renew(item)">Новая ссылка</v-btn>
        </template>
        <template #no-data>Сообществ пока нет</template>
      </v-data-table>
    </v-card>

    <v-dialog v-model="dialog" max-width="560" persistent>
      <v-card>
        <v-card-title>Новое сообщество</v-card-title>
        <v-card-text>
          <v-text-field v-model="name" label="Название" />
          <v-text-field v-model="address" label="Адрес" />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="dialog = false">Отмена</v-btn>
          <v-btn class="admin-panel__btn-primary" :loading="saving" @click="save">Создать</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </section>
</template>

<style scoped lang="scss">
.communities-page {
  display: flex;
  flex-direction: column;
  gap: to-rem(16);

  &__head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: to-rem(16);
  }

  &__hint {
    margin: 0;
    color: var(--admin-muted);
  }

  &__table :deep(tbody tr) {
    cursor: pointer;
  }

  &__invite {
    display: inline-flex;
    align-items: center;
    gap: to-rem(2);
  }
}
</style>
