<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
        <meta name="theme-color" content="#FFFBF5">

        <title inertia>{{ config('app.name', 'History Maker') }}</title>

        @if (! empty($ogMeta))
            <meta property="og:title" content="{{ $ogMeta['title'] ?? config('app.name') }}">
            <meta property="og:description" content="{{ $ogMeta['description'] ?? '' }}">
            <meta property="og:image" content="{{ $ogMeta['image'] ?? url('/img/logoHM.png') }}">
            <meta property="og:url" content="{{ $ogMeta['url'] ?? url()->current() }}">
            <meta property="og:type" content="website">
        @endif

        <link rel="icon" type="image/png" href="/img/logoHM.png">
        <link rel="preconnect" href="https://fonts.bunny.net">
        <link
            href="https://fonts.bunny.net/css?family=jetbrains-mono:400,500,600,700|plus-jakarta-sans:400,500,600,700|space-grotesk:500,600,700"
            rel="stylesheet"
        />

        @routes
        @viteReactRefresh
        @vite(['resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        @inertiaHead
    </head>
    <body class="bg-[#FFFBF5] font-sans text-[#42354F] antialiased selection:bg-[#C3ACD0]/40 selection:text-[#23192D]">
        @inertia
    </body>
</html>
