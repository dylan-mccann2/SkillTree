<template>
  <div class="login-page">
    <div class="login-card">
      <h1 class="logo">Skill Tree</h1>
      <h2>{{ isSignUp ? 'Create Account' : 'Sign In' }}</h2>

      <form @submit.prevent="handleSubmit">
        <label for="email">Email</label>
        <input
          id="email"
          v-model="email"
          type="email"
          placeholder="you@example.com"
          required
        />

        <label for="password">Password</label>
        <input
          id="password"
          v-model="password"
          type="password"
          placeholder="Your password"
          required
          minlength="6"
        />

        <p v-if="errorMsg" class="error">{{ errorMsg }}</p>
        <p v-if="successMsg" class="success">{{ successMsg }}</p>

        <button type="submit" :disabled="loading">
          {{ loading ? 'Loading...' : isSignUp ? 'Sign Up' : 'Sign In' }}
        </button>
      </form>

      <p class="toggle">
        {{ isSignUp ? 'Already have an account?' : "Don't have an account?" }}
        <a href="#" @click.prevent="toggleMode">
          {{ isSignUp ? 'Sign In' : 'Sign Up' }}
        </a>
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
const supabase = useSupabaseClient()
const router = useRouter()
const { origin } = useRequestURL()

const route = useRoute()

const email = ref('')
const password = ref('')
const isSignUp = ref(false)
const loading = ref(false)
const errorMsg = ref(route.query.error ? String(route.query.error) : '')
const successMsg = ref('')

function toggleMode() {
  isSignUp.value = !isSignUp.value
  errorMsg.value = ''
  successMsg.value = ''
}

async function handleSubmit() {
  loading.value = true
  errorMsg.value = ''
  successMsg.value = ''

  if (isSignUp.value) {
    const { error } = await supabase.auth.signUp({
      email: email.value,
      password: password.value,
      options: {
        emailRedirectTo: `${origin}/confirm`,
      },
    })
    if (error) {
      errorMsg.value = error.message
    } else {
      successMsg.value = 'Check your email to confirm your account, then sign in.'
      isSignUp.value = false
    }
  } else {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.value,
      password: password.value,
    })
    if (error) {
      errorMsg.value = error.message
    } else {
      router.push('/')
    }
  }

  loading.value = false
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #0a0a1a;
}

.login-card {
  width: 100%;
  max-width: 380px;
  padding: 2.5rem 2rem;
  background: rgba(12, 12, 30, 0.8);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid rgba(100, 255, 218, 0.08);
  border-radius: 16px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
  color: white;
}

.logo {
  font-size: 1rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  background: linear-gradient(135deg, #64ffda, #48c9b0);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  text-align: center;
  margin: 0 0 1.5rem;
}

h2 {
  font-size: 1.25rem;
  font-weight: 600;
  margin: 0 0 1.5rem;
  text-align: center;
}

form {
  display: flex;
  flex-direction: column;
}

label {
  font-size: 0.75rem;
  font-weight: 500;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.5);
  margin-bottom: 0.4rem;
}

input {
  padding: 0.6rem 0.75rem;
  margin-bottom: 1rem;
  border: 1px solid rgba(100, 255, 218, 0.15);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.05);
  color: white;
  font-size: 0.9rem;
  outline: none;
  transition: border-color 0.2s ease;
}

input:focus {
  border-color: #64ffda;
}

input::placeholder {
  color: rgba(255, 255, 255, 0.25);
}

button {
  padding: 0.65rem;
  border: none;
  border-radius: 8px;
  background: linear-gradient(135deg, #64ffda, #48c9b0);
  color: #0a0a1a;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  transition: opacity 0.2s ease;
}

button:hover:not(:disabled) {
  opacity: 0.85;
}

button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.error {
  color: #ff6b6b;
  font-size: 0.8rem;
  margin: 0 0 0.75rem;
}

.success {
  color: #64ffda;
  font-size: 0.8rem;
  margin: 0 0 0.75rem;
}

.toggle {
  text-align: center;
  margin-top: 1.25rem;
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.45);
}

.toggle a {
  color: #64ffda;
  text-decoration: none;
  font-weight: 500;
}

.toggle a:hover {
  text-decoration: underline;
}
</style>
