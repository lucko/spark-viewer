import { useState } from 'react';
import { WorldStatistics_GameRule } from '../../../../proto/spark_pb';
import { valueType } from '../../../util/format';
import MetadataSearch from '../MetadataSearch';

export interface GameRulesProps {
    gameRules: WorldStatistics_GameRule[];
}

export default function GameRules({ gameRules }: GameRulesProps) {
    const [search, setSearch] = useState('');
    const [showDefaults, setShowDefaults] = useState<boolean>(false);

    const query = search.trim().toLowerCase();
    const matches = (rule: WorldStatistics_GameRule) =>
        !query || rule.name.toLowerCase().includes(query);

    const overridden = gameRules.filter(
        rule => !gameRuleIsDefaultInAllWorlds(rule)
    );
    const visibleOverridden = overridden.filter(matches);
    const visibleDefaults = gameRules.filter(matches);

    return (
        <div className="md-tab gamerules">
            <MetadataSearch
                value={search}
                onChange={setSearch}
                placeholder="Filter game rules..."
            />

            <section>
                <h3 className="md-section-title">
                    Overridden game rules{' '}
                    <span className="md-muted">
                        (
                        {query
                            ? `${visibleOverridden.length} of ${overridden.length}`
                            : overridden.length}
                        )
                    </span>
                </h3>
                {overridden.length === 0 ? (
                    <p className="md-muted">
                        All game rules are set to their default values.
                    </p>
                ) : visibleOverridden.length === 0 ? (
                    <p className="md-muted">
                        No overridden game rules match &quot;{search.trim()}
                        &quot;.
                    </p>
                ) : (
                    <table className="md-table">
                        <thead>
                            <tr>
                                <th>Rule</th>
                                <th>Default</th>
                                <th>Overridden in</th>
                            </tr>
                        </thead>
                        <tbody>
                            {visibleOverridden.map(rule => (
                                <tr key={rule.name}>
                                    <td className="key">{rule.name}</td>
                                    <td>
                                        <GameRuleValue
                                            value={rule.defaultValue}
                                        />
                                    </td>
                                    <td>
                                        <div className="overrides">
                                            {Object.entries(rule.worldValues)
                                                .filter(
                                                    ([, value]) =>
                                                        value !==
                                                        rule.defaultValue
                                                )
                                                .map(([world, value]) => (
                                                    <span
                                                        key={world}
                                                        className="override"
                                                    >
                                                        {world}:{' '}
                                                        <GameRuleValue
                                                            value={value}
                                                        />
                                                    </span>
                                                ))}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </section>

            <section>
                <h3 className="md-section-title">
                    All defaults{' '}
                    <span className="md-muted">
                        (
                        {query
                            ? `${visibleDefaults.length} of ${gameRules.length}`
                            : gameRules.length}
                        )
                    </span>
                    <button
                        className="md-button"
                        onClick={() => setShowDefaults(value => !value)}
                    >
                        {showDefaults ? 'Hide' : 'Show'}
                    </button>
                </h3>
                {showDefaults && visibleDefaults.length === 0 && (
                    <p className="md-muted">
                        No game rules match &quot;{search.trim()}&quot;.
                    </p>
                )}
                {showDefaults && visibleDefaults.length > 0 && (
                    <table className="md-table defaults-table">
                        <tbody>
                            {visibleDefaults.map(rule => (
                                <tr key={rule.name}>
                                    <td className="key">{rule.name}</td>
                                    <td>
                                        <GameRuleValue
                                            value={rule.defaultValue}
                                        />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </section>
        </div>
    );
}

const GameRuleValue = ({ value }: { value: string }) => (
    <span className={`md-value-${valueType(value)}`}>{value}</span>
);

const gameRuleIsDefaultInAllWorlds = (gameRule: WorldStatistics_GameRule) => {
    const worldValuesSet = Array.from(
        new Set(Object.values(gameRule.worldValues))
    );
    return (
        worldValuesSet.length === 1 &&
        worldValuesSet[0] === gameRule.defaultValue
    );
};
