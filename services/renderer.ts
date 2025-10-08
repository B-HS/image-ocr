import sharp from 'sharp'
import type { TranslationResult } from '../types'

const createVerticalTextSVG = (escapedText: string, fontSize: number, svgWidth: number, svgHeight: number, polygonPoints: string) => {
    const innerPadding = 6
    const chars = escapedText.split('')
    const charSpacing = fontSize * 1.35
    const maxColumnHeight = svgHeight - innerPadding * 2
    const charsPerColumn = Math.floor(maxColumnHeight / charSpacing)
    const columnSpacing = fontSize * 1.5

    const columns = []
    for (let i = 0; i < chars.length; i += charsPerColumn) {
        columns.push(chars.slice(i, i + charsPerColumn))
    }

    const textElements = columns
        .map((column, colIndex) => {
            const startX = svgWidth - innerPadding - colIndex * columnSpacing - fontSize * 0.5
            const startY = innerPadding + fontSize

            const textContent = column
                .map((char, charIndex) => `<tspan x="${startX}" dy="${charIndex === 0 ? 0 : charSpacing}">${char}</tspan>`)
                .join('')

            return `<text
          x="${startX}"
          y="${startY}"
          text-anchor="middle"
          dominant-baseline="text-before-edge"
          font-size="${fontSize}"
          font-family="-apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Malgun Gothic', 'Noto Sans KR', sans-serif"
          font-weight="700"
          fill="black"
        >${textContent}</text>`
        })
        .join('')

    return `
        <svg width="${svgWidth}" height="${svgHeight}">
          <polygon points="${polygonPoints}" fill="white" opacity="0.99"/>
          ${textElements}
        </svg>
      `
}

const createHorizontalTextSVG = (escapedText: string, fontSize: number, svgWidth: number, svgHeight: number, polygonPoints: string) => {
    const innerPadding = 6
    const maxLineWidth = svgWidth - innerPadding * 2
    const lineSpacing = fontSize * 1.4

    const chars = escapedText.split('')
    const lines = []
    let currentLine = ''
    const avgCharWidth = fontSize * 0.65

    for (const char of chars) {
        const testLine = currentLine + char
        const estimatedWidth = testLine.length * avgCharWidth

        if (estimatedWidth > maxLineWidth && currentLine.length > 0) {
            lines.push(currentLine)
            currentLine = char
        } else {
            currentLine = testLine
        }
    }
    if (currentLine) {
        lines.push(currentLine)
    }

    const startX = innerPadding
    const startY = innerPadding + fontSize * 0.8

    const textContent = lines.map((line, i) => `<tspan x="${startX}" dy="${i === 0 ? 0 : lineSpacing}">${line}</tspan>`).join('')

    return `
        <svg width="${svgWidth}" height="${svgHeight}">
          <polygon points="${polygonPoints}" fill="white" opacity="0.99"/>
          <text
            x="${startX}"
            y="${startY}"
            text-anchor="start"
            dominant-baseline="text-before-edge"
            font-size="${fontSize}"
            font-family="-apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Malgun Gothic', 'Noto Sans KR', sans-serif"
            font-weight="700"
            fill="black"
          >${textContent}</text>
        </svg>
      `
}

export const renderTextOnImage = async (originalBuffer: Buffer, translations: TranslationResult[], originalWidth: number, originalHeight: number) => {
    const composites = []

    for (const t of translations) {
        const tl = { x: t.boundingBox.topLeft.x * originalWidth, y: t.boundingBox.topLeft.y * originalHeight }
        const tr = { x: t.boundingBox.topRight.x * originalWidth, y: t.boundingBox.topRight.y * originalHeight }
        const br = { x: t.boundingBox.bottomRight.x * originalWidth, y: t.boundingBox.bottomRight.y * originalHeight }
        const bl = { x: t.boundingBox.bottomLeft.x * originalWidth, y: t.boundingBox.bottomLeft.y * originalHeight }

        const width = Math.max(tr.x - tl.x, br.x - bl.x)
        const height = Math.max(bl.y - tl.y, br.y - tr.y)

        const expandRatio = 1.05
        const expandX = (width * (expandRatio - 1)) / 2
        const expandY = (height * (expandRatio - 1)) / 2

        const expandedTL = { x: tl.x - expandX, y: tl.y - expandY }
        const expandedTR = { x: tr.x + expandX, y: tr.y - expandY }
        const expandedBR = { x: br.x + expandX, y: br.y + expandY }
        const expandedBL = { x: bl.x - expandX, y: bl.y + expandY }

        const minX = Math.min(expandedTL.x, expandedTR.x, expandedBR.x, expandedBL.x)
        const minY = Math.min(expandedTL.y, expandedTR.y, expandedBR.y, expandedBL.y)
        const maxX = Math.max(expandedTL.x, expandedTR.x, expandedBR.x, expandedBL.x)
        const maxY = Math.max(expandedTL.y, expandedTR.y, expandedBR.y, expandedBL.y)

        const svgWidth = Math.round(maxX - minX)
        const svgHeight = Math.round(maxY - minY)

        const relTL = { x: expandedTL.x - minX, y: expandedTL.y - minY }
        const relTR = { x: expandedTR.x - minX, y: expandedTR.y - minY }
        const relBR = { x: expandedBR.x - minX, y: expandedBR.y - minY }
        const relBL = { x: expandedBL.x - minX, y: expandedBL.y - minY }

        const textLength = t.translatedText.length
        const isVerticalText = t.textDirection === 'vertical'

        const padding = 6
        const availableWidth = width - padding * 2
        const availableHeight = height - padding * 2

        let fontSize
        if (isVerticalText) {
            const heightPerChar = availableHeight / Math.max(textLength, 2)
            const widthLimit = availableWidth * 0.7
            fontSize = Math.max(Math.min(Math.round(heightPerChar / 1.3), Math.round(widthLimit), 24), 10)
        } else {
            const estimatedCharWidth = availableWidth / (textLength * 0.65)
            const estimatedLineHeight = availableHeight / 2.5
            fontSize = Math.max(Math.min(Math.round(estimatedCharWidth), Math.round(estimatedLineHeight), 24), 10)
        }

        const escapedText = t.translatedText
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&apos;')

        const polygonPoints = `${relTL.x},${relTL.y} ${relTR.x},${relTR.y} ${relBR.x},${relBR.y} ${relBL.x},${relBL.y}`

        const combinedSvg = isVerticalText
            ? createVerticalTextSVG(escapedText, fontSize, svgWidth, svgHeight, polygonPoints)
            : createHorizontalTextSVG(escapedText, fontSize, svgWidth, svgHeight, polygonPoints)

        const svgBuffer = Buffer.from(combinedSvg)
        composites.push({ input: svgBuffer, top: Math.round(minY), left: Math.round(minX) })
    }

    return await sharp(originalBuffer).composite(composites).png().toBuffer()
}
