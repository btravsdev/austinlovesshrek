#!/usr/bin/env node

const fs = require('fs')
const { join } = require('path')
const contentful = require('contentful')

const projectRoot = join(__dirname, '..')
const outputDir = join(projectRoot, 'content-models')

/**
 * Load .env.local without overriding variables already set in the environment.
 */
const loadEnvFile = filePath => {
  if (!fs.existsSync(filePath)) {
    return
  }

  const lines = fs.readFileSync(filePath, 'utf8').split('\n')

  lines.forEach(line => {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) {
      return
    }

    const separator = trimmed.indexOf('=')
    if (separator === -1) {
      return
    }

    const key = trimmed.slice(0, separator).trim()
    let value = trimmed.slice(separator + 1).trim()

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }

    if (process.env[key] === undefined) {
      process.env[key] = value
    }
  })
}

const readConfig = () => {
  loadEnvFile(join(projectRoot, '.env.local'))

  const spaceId = process.env.CONTENTFUL_SPACE_ID
  const accessToken = process.env.CONTENTFUL_DELIVERY_ACCESS_TOKEN
  const environment = process.env.CONTENTFUL_ENVIRONMENT || 'master'

  const missing = []
  if (!spaceId) missing.push('CONTENTFUL_SPACE_ID')
  if (!accessToken) missing.push('CONTENTFUL_DELIVERY_ACCESS_TOKEN')

  if (missing.length > 0) {
    throw new Error(`Missing ${missing.join(' and ')} in .env.local`)
  }

  return { spaceId, accessToken, environment }
}

const formatDuration = milliseconds => {
  const seconds = Math.round(milliseconds / 1000)
  if (seconds < 60) {
    return `${seconds}s`
  }

  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  return `${minutes}m ${remainingSeconds}s`
}

/**
 * Clean up old content model files that no longer exist in Contentful
 */
const cleanupOldModels = currentContentTypeIds => {
  if (!fs.existsSync(outputDir)) {
    return
  }

  const existingFiles = fs.readdirSync(outputDir).filter(file => file.endsWith('.json') && file !== 'index.json')

  const filesToDelete = existingFiles.filter(file => {
    const contentTypeId = file.replace('.json', '')
    return !currentContentTypeIds.includes(contentTypeId)
  })

  if (filesToDelete.length > 0) {
    console.log('\nRemoving obsolete content models:')
    filesToDelete.forEach(file => {
      const filePath = join(outputDir, file)
      fs.unlinkSync(filePath)
      console.log(`  Deleted ${file}`)
    })
  }
}

/**
 * The delivery API returns at most 1000 content types per request.
 */
const fetchAllContentTypes = async client => {
  const limit = 1000
  let skip = 0
  let total = Infinity
  const items = []

  while (skip < total) {
    const page = await client.getContentTypes({ limit, skip })
    total = page.total
    items.push(...page.items)
    skip += page.items.length

    if (page.items.length === 0) {
      break
    }
  }

  return items
}

/**
 * Download all published content models from Contentful.
 * Saves each content type as a separate JSON file in content-models/.
 */
const downloadContentModels = async () => {
  const startTime = Date.now()

  console.log('Starting content model download...')

  const config = readConfig()

  try {
    console.log('Connecting to Contentful...')
    const client = contentful.createClient({
      space: config.spaceId,
      accessToken: config.accessToken,
      environment: config.environment
    })

    const space = await client.getSpace()
    console.log(`Connected to space: ${space.name} (${config.environment})`)

    console.log('Fetching content types...')
    const contentTypes = await fetchAllContentTypes(client)
    console.log(`Fetched ${contentTypes.length} content types`)

    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true })
      console.log(`Created output directory: ${outputDir}`)
    }

    const currentContentTypeIds = contentTypes.map(contentType => contentType.sys.id)
    cleanupOldModels(currentContentTypeIds)

    console.log('\nSaving content models:')
    contentTypes.forEach(contentType => {
      const fileName = `${contentType.sys.id}.json`
      const filePath = join(outputDir, fileName)

      fs.writeFileSync(filePath, JSON.stringify(contentType, null, 2))

      const fieldCount = contentType.fields?.length || 0
      console.log(`  ${fileName} (${fieldCount} fields)`)
    })

    const indexData = {
      timestamp: new Date().toISOString(),
      spaceId: config.spaceId,
      environment: config.environment,
      contentTypes: contentTypes.map(contentType => ({
        id: contentType.sys.id,
        name: contentType.name,
        description: contentType.description || '',
        fieldCount: contentType.fields?.length || 0,
        fileName: `${contentType.sys.id}.json`
      }))
    }

    fs.writeFileSync(join(outputDir, 'index.json'), JSON.stringify(indexData, null, 2))
    console.log('\nCreated index file: index.json')

    const duration = formatDuration(Date.now() - startTime)
    console.log(`\nDownload completed in ${duration}`)
    console.log(`Location: ${outputDir}`)
    console.log(`Total models: ${contentTypes.length}`)

    console.log('\nContent Types:')
    contentTypes.forEach(contentType => {
      const fieldCount = contentType.fields?.length || 0
      console.log(`  ${contentType.name} (${contentType.sys.id}) - ${fieldCount} fields`)
    })
  } catch (error) {
    console.error(`\nDownload failed: ${error.message}`)
    if (error.stack && process.env.DEBUG) {
      console.error(error.stack)
    }
    process.exit(1)
  }
}

if (require.main === module) {
  downloadContentModels()
}

module.exports = downloadContentModels
