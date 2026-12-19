export function humanFriendlyPercentage(percentage: number) {
    return (percentage * 100).toFixed(2) + '%';
}

export function formatTime(time: number, n = 2) {
    return parseFloat(time.toFixed(n));
}

export function formatBytes(bytes: number, n = 1) {
    if (bytes < 0) {
        return 'invalid';
    }
    if (bytes === 0) {
        return '0 bytes';
    }
    const sizes = ['bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];
    const sizeIndex = Math.floor(Math.log(bytes) / Math.log(1024));
    return (
        parseFloat((bytes / Math.pow(1024, sizeIndex)).toFixed(n)) +
        ' ' +
        sizes[sizeIndex]
    );
}

export function formatBytesShort(bytes: number, n = 1) {
    if (bytes < 0) {
        return 'invalid';
    }
    if (bytes === 0) {
        return '0B';
    }
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];
    const sizeIndex = Math.floor(Math.log(bytes) / Math.log(1024));
    return (
        parseFloat((bytes / Math.pow(1024, sizeIndex)).toFixed(n)) +
        sizes[sizeIndex]
    );
}

export function formatDuration(duration: number) {
    const seconds = Math.abs(Math.ceil(duration / 1000));
    const h = (seconds - (seconds % 3600)) / 3600;
    const m = ((seconds - (seconds % 60)) / 60) % 60;
    const s = seconds % 60;

    let str = [];
    if (h) str.push(h + 'h');
    if (m) str.push(m + 'm');
    if (s) str.push(s + 's');

    return str.join(' ');
}

export function formatDate(startTime: number | string | Date) {
    const start = new Date(startTime);
    const time = start
        .toLocaleTimeString([], {
            hour12: true,
            hour: '2-digit',
            minute: '2-digit',
        })
        .replace(' ', '');
    const date = start.toLocaleDateString();
    return [time, date];
}

export function formatNumber(value: number) {
    return value.toLocaleString('en-US', {
        maximumSignificantDigits: value > 1 ? 3 : value > 0.1 ? 2 : 1,
        useGrouping: false,
    });
}

export type ValueType = 'true' | 'false' | 'number' | 'string' | 'null';

// plain numbers, optionally with a size suffix (512m, 32G, 64KB)
const NUMBER_LIKE = /^-?\d+(\.\d+)?([kKmMgGtT][bB]?)?$/;

/**
 * How a config / flag / game rule value should be coloured.
 */
export function valueType(value: unknown): ValueType {
    if (value === null || value === undefined) return 'null';
    if (typeof value === 'boolean') return value ? 'true' : 'false';
    if (typeof value === 'number') return 'number';
    const text = String(value);
    if (text === 'true' || text === 'false') return text;
    if (NUMBER_LIKE.test(text)) return 'number';
    return 'string';
}
