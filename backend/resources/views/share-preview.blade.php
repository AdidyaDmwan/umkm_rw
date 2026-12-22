<!doctype html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ $title }} · {{ $siteName }}</title>
    <meta name="description" content="{{ $description }}">
    <meta name="robots" content="noindex">
    <link rel="canonical" href="{{ $targetUrl }}">

    <meta property="og:type" content="website">
    <meta property="og:site_name" content="{{ $siteName }}">
    <meta property="og:locale" content="id_ID">
    <meta property="og:title" content="{{ $title }}">
    <meta property="og:description" content="{{ $description }}">
    <meta property="og:url" content="{{ $shareUrl }}">
    <meta property="og:image" content="{{ $imageUrl }}">
    <meta property="og:image:alt" content="{{ $hasPhoto ? 'Foto '.$title : 'Logo '.$siteName }}">
    <meta name="twitter:card" content="{{ $hasPhoto ? 'summary_large_image' : 'summary' }}">

    {{-- Warga yang membuka tautan langsung diarahkan ke halaman di aplikasi --}}
    <meta http-equiv="refresh" content="0; url={{ $targetUrl }}">
    <style>
        body { font-family: system-ui, sans-serif; margin: 0; min-height: 100vh; display: grid; place-items: center; color: #14310c; }
        a { color: #1c5b10; font-weight: 600; }
    </style>
</head>
<body>
    <p>Membuka <a href="{{ $targetUrl }}">{{ $title }}</a> di {{ $siteName }}…</p>
    <script>window.location.replace(@json($targetUrl));</script>
</body>
</html>
