<template>
  <header class="header">
    <h1>My App</h1>
    <nav>
      <NuxtLink to="/">Home</NuxtLink>
      <NuxtLink to="/about">About</NuxtLink>
    </nav>
  </header>
  <main>
    <SkillTree />
  </main>
</template>

<style scoped>
.header {
  padding: 1rem;
  background: #333;
  color: white;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

nav a {
  margin-left: 1rem;
  color: white;
  text-decoration: none;
}
</style>