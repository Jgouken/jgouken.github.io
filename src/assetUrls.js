const assetFiles = import.meta.glob(['../{audio,images}/**/*', '!../audio/**/*.wav'], {
    eager: true,
    import: 'default',
    query: '?url',
})

export function getAudioURL(filename) {
    const path = `../audio/${filename}`
    const url = assetFiles[path]
    if (typeof url !== 'string') {
        throw new Error(`Audio file not found: ${path}`)
    }
    return url
}

export function getImageUrl(filename) {
    const path = `../images/${filename}`
    const url = assetFiles[path]
    if (typeof url !== 'string') {
        throw new Error(`Image file not found: ${path}`)
    }
    return url
}
