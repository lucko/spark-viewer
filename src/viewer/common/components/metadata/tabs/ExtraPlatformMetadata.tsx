import { ConfigurationBrowser } from './ConfigurationBrowser';

export interface ExtraPlatformMetadataProps {
    data: Record<string, any>;
}

export default function ExtraPlatformMetadata({
    data,
}: ExtraPlatformMetadataProps) {
    return (
        <ConfigurationBrowser
            data={data}
            description="Some extra metadata was provided by the platform."
        />
    );
}
