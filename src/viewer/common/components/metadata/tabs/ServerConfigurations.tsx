import { ConfigurationBrowser } from './ConfigurationBrowser';

export interface ServerConfigurationsProps {
    parsedConfigurations: Record<string, any>;
}

export default function ServerConfigurations({
    parsedConfigurations,
}: ServerConfigurationsProps) {
    return (
        <ConfigurationBrowser
            data={parsedConfigurations}
            description="The server is using the following configuration settings."
        />
    );
}
